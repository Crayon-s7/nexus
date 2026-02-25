from __future__ import annotations

from backend.config import Settings
from backend.schemas import ChatMessage
from backend.skills.manager import SkillManager
from backend.skills.tool_mapping import get_tools_for_skill

from agentscope.agent import ReActAgent
from agentscope.formatter import DashScopeChatFormatter
from agentscope.memory import InMemoryMemory
from agentscope.message import Msg
from agentscope.model import DashScopeChatModel
from agentscope.tool import Toolkit


def create_agent(settings: Settings, skill_manager: SkillManager) -> ReActAgent:
    """创建 ReActAgent，根据启用的 Skill 加载工具。"""
    toolkit = Toolkit()

    # 初始化 Skill 系统（只执行一次）
    # Note: 实际应该在应用启动时调用，这里简化处理
    # import asyncio
    # asyncio.create_task(skill_manager.initialize())

    # 获取启用的 Skill 并加载工具
    enabled_skill_ids = skill_manager.db.get_enabled_skill_ids()

    # 为每个启用的内置 Skill 创建 ToolGroup
    for skill_id in enabled_skill_ids:
        if skill_id in ["code", "file", "web"]:
            # 获取 Skill 信息
            skill = skill_manager.db.get_skill(skill_id)
            if skill:
                # 创建 ToolGroup
                toolkit.create_tool_group(
                    group_name=skill_id,
                    description=skill.description,
                    active=True,
                )
                # 注册工具到该 group
                for tool_func in get_tools_for_skill(skill_id):
                    toolkit.register_tool_function(
                        tool_func,
                        group_name=skill_id,
                    )

    # 注册 AgentSkill（直接从 toolkit 获取）
    # Note: AgentSkill 的注册由 toolkit 管理，通过 get_agent_skill_prompt 获取提示

    model = DashScopeChatModel(
        api_key=settings.dashscope_api_key,
        model_name=settings.model_name,
        enable_thinking=False,
        stream=False,
    )

    # 构建 system prompt
    base_prompt = (
        "你是 Nexus，一个智能电脑助手。你可以帮助用户执行 Python 代码、Shell 命令和查看文件。"
        "用工具完成任务后，用简洁的中文回复用户。"
    )

    # 添加 AgentSkill 提示
    skill_prompt = skill_manager.get_agentskill_prompt()
    if skill_prompt:
        base_prompt += f"\n\n{skill_prompt}"

    return ReActAgent(
        name="Nexus",
        sys_prompt=base_prompt,
        model=model,
        formatter=DashScopeChatFormatter(),
        toolkit=toolkit,
        memory=InMemoryMemory(),
    )


def to_memory_messages(messages: list[ChatMessage]) -> list[Msg]:
    return [to_agent_message(message) for message in messages]


def to_agent_message(message: ChatMessage) -> Msg:
    name = "User" if message.role == "user" else "Nexus"
    return Msg(name=name, content=message.content or "", role=message.role)