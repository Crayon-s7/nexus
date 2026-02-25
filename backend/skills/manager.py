"""Skill 管理器模块。

封装 AgentScope Toolkit，提供 Skill 管理功能。
"""

from __future__ import annotations

import os
from typing import Callable

from agentscope.tool import Toolkit

from backend.skills.database import SkillDatabase
from backend.skills.schemas import Skill
from backend.skills.tool_mapping import get_tools_for_skill, is_builtin_skill


class SkillManager:
    """Skill 管理器。

    管理 Skill 的加载、启用/禁用，以及 Toolkit 的同步。

    Attributes:
        db: Skill 数据库
        toolkit: AgentScope Toolkit 实例
    """

    def __init__(self, db_path: str, toolkit: Toolkit) -> None:
        """初始化 Skill 管理器。

        Args:
            db_path: SQLite 数据库路径
            toolkit: AgentScope Toolkit 实例
        """
        self.db = SkillDatabase(db_path)
        self.toolkit = toolkit
        self._initialized = False

    async def initialize(self) -> None:
        """初始化 Skill 系统。

        加载数据库中的 Skill 配置，同步到 Toolkit。
        """
        if self._initialized:
            return

        # 1. 加载内置 ToolGroup Skill
        for skill in self.db.get_all_skills():
            if skill.type == "toolgroup" and is_builtin_skill(skill.id):
                # 创建 ToolGroup
                self.toolkit.create_tool_group(
                    group_name=skill.id,
                    description=skill.description,
                    active=skill.is_enabled,
                )
                # 注册工具函数到对应 group
                for tool_func in get_tools_for_skill(skill.id):
                    self.toolkit.register_tool_function(
                        tool_func,
                        group_name=skill.id,
                    )

        # 2. 加载自定义 AgentSkill
        for skill in self.db.get_all_skills():
            if skill.type == "agentskill" and skill.source_path:
                if os.path.isdir(skill.source_path):
                    self.toolkit.register_agent_skill(skill.source_path)

        # 3. MCP Skill 暂不自动加载（需要异步连接）

        self._initialized = True

    def get_all_skills(self) -> list[Skill]:
        """获取所有 Skill。

        Returns:
            Skill 列表
        """
        return self.db.get_all_skills()

    def get_skill(self, skill_id: str) -> Skill | None:
        """获取单个 Skill。

        Args:
            skill_id: Skill ID

        Returns:
            Skill 对象，不存在则返回 None
        """
        return self.db.get_skill(skill_id)

    async def toggle_skill(self, skill_id: str, is_enabled: bool) -> Skill:
        """切换 Skill 启用状态。

        Args:
            skill_id: Skill ID
            is_enabled: 是否启用

        Returns:
            更新后的 Skill

        Raises:
            ValueError: Skill 不存在或不可切换
        """
        skill = self.db.get_skill(skill_id)
        if not skill:
            raise ValueError(f"Skill '{skill_id}' not found")

        if skill.type == "agentskill":
            raise ValueError("AgentSkill cannot be toggled, it's always active")

        # 更新数据库
        updated = self.db.toggle_skill(skill_id, is_enabled)
        if not updated:
            raise ValueError(f"Failed to toggle skill '{skill_id}'")

        # 更新 Toolkit ToolGroup 状态
        if skill.type == "toolgroup" and skill_id in self.toolkit.groups:
            self.toolkit.groups[skill_id].active = is_enabled

        # MCP 处理暂不实现

        return self.db.get_skill(skill_id)

    async def add_agent_skill(self, skill_dir: str) -> Skill:
        """添加 AgentSkill。

        Args:
            skill_dir: AgentSkill 目录路径

        Returns:
            添加的 Skill

        Raises:
            ValueError: 目录无效或 SKILL.md 格式错误
        """
        # 1. 验证并注册到 Toolkit
        self.toolkit.register_agent_skill(skill_dir)

        # 2. 从 Toolkit 获取 skill 信息
        skill_name = None
        skill_desc = ""
        for name, agent_skill in self.toolkit.skills.items():
            if agent_skill["dir"] == skill_dir:
                skill_name = name
                skill_desc = agent_skill["description"]
                break

        if not skill_name:
            raise ValueError(f"Failed to register agent skill from '{skill_dir}'")

        # 3. 保存到数据库
        skill = Skill(
            id=skill_name.lower().replace(" ", "-"),
            type="agentskill",
            name=skill_name,
            description=skill_desc,
            source_path=skill_dir,
            is_enabled=True,  # AgentSkill 总是启用
        )
        return self.db.add_skill(skill)

    async def add_mcp_skill(
        self,
        name: str,
        description: str,
        server_config: dict,
    ) -> Skill:
        """添加 MCP Skill。

        Args:
            name: Skill 名称
            description: Skill 描述
            server_config: MCP 服务器配置

        Returns:
            添加的 Skill
        """
        import shortuuid

        skill_id = f"mcp-{shortuuid.uuid()[:8]}"

        skill = Skill(
            id=skill_id,
            type="mcp",
            name=name,
            description=description,
            config=server_config,
            is_enabled=False,  # MCP 默认不启用，需要手动开启
        )
        return self.db.add_skill(skill)

    async def delete_skill(self, skill_id: str) -> bool:
        """删除 Skill（仅自定义 Skill）。

        Args:
            skill_id: Skill ID

        Returns:
            是否删除成功

        Raises:
            ValueError: 内置 Skill 不可删除
        """
        if is_builtin_skill(skill_id):
            raise ValueError(f"Built-in skill '{skill_id}' cannot be deleted")

        skill = self.db.get_skill(skill_id)
        if not skill:
            return False

        # 从 Toolkit 移除
        if skill.type == "agentskill":
            self.toolkit.remove_agent_skill(skill.name)

        # 从数据库删除
        return self.db.delete_skill(skill_id)

    def get_enabled_tools(self) -> list[Callable]:
        """获取所有启用的工具函数。

        Returns:
            工具函数列表
        """
        enabled_tools = []
        enabled_ids = self.db.get_enabled_skill_ids()

        for skill_id in enabled_ids:
            if is_builtin_skill(skill_id):
                enabled_tools.extend(get_tools_for_skill(skill_id))

        return enabled_tools

    def get_agentskill_prompt(self) -> str | None:
        """获取 AgentSkill 提示。

        Returns:
            AgentSkill 提示文本，无 AgentSkill 则返回 None
        """
        return self.toolkit.get_agent_skill_prompt()
