"""Skill 系统 Pydantic 类型定义

本模块定义 Nexus Skill 系统的所有数据模型，对应前端 TypeScript 类型。
与 AgentScope 的 Toolkit/ToolGroup/AgentSkill 概念对齐。
"""

from __future__ import annotations

from typing import Literal

# Skill 类型别名
SkillType = Literal["toolgroup", "agentskill", "mcp"]

from pydantic import BaseModel, Field


class Skill(BaseModel):
    """Skill 模型

    Skill 是 Nexus 中可管理的功能单元，包含三种类型：
    - toolgroup: 工具函数分组，可动态启用/禁用
    - agentskill: 文件夹形式的技能包，包含 SKILL.md
    - mcp: MCP 服务器提供的工具集

    Attributes:
        id: Skill 唯一标识符
        type: Skill 类型
        name: 显示名称
        description: 技能描述
        icon: 图标（emoji 或 URL）
        is_enabled: 是否启用（仅 toolgroup/mcp 可切换）
        source_path: AgentSkill 目录路径或 MCP 配置 JSON
        config: 扩展配置（MCP 参数等）
    """

    id: str = Field(..., description="Skill 唯一标识符")
    type: Literal["toolgroup", "agentskill", "mcp"] = Field(
        ...,
        description="Skill 类型: toolgroup(工具分组) | agentskill(技能包) | mcp(MCP服务器)",
    )
    name: str = Field(..., description="显示名称")
    description: str = Field(..., description="技能描述")
    icon: str = Field(default="🛠️", description="图标（emoji 或 URL）")
    is_enabled: bool = Field(
        default=False,
        description="是否启用（仅 toolgroup/mcp 类型可切换）",
    )
    source_path: str | None = Field(
        default=None,
        description="AgentSkill 目录路径或 MCP 配置 JSON",
    )
    config: dict = Field(default_factory=dict, description="扩展配置（MCP 参数等）")


class SkillCreate(BaseModel):
    """创建 Skill 请求基类

    用于添加新的自定义 Skill（AgentSkill 或 MCP）。
    """

    name: str = Field(..., description="显示名称")
    description: str = Field(..., description="技能描述")
    icon: str = Field(default="🛠️", description="图标")


class AgentSkillCreate(SkillCreate):
    """创建 AgentSkill 请求

    Attributes:
        skill_dir: AgentSkill 目录路径，必须包含 SKILL.md 文件
    """

    type: Literal["agentskill"] = Field(default="agentskill", frozen=True)
    skill_dir: str = Field(
        ...,
        description="AgentSkill 目录路径，必须包含 SKILL.md 文件",
    )


class MCPSkillCreate(SkillCreate):
    """创建 MCP Skill 请求

    Attributes:
        server_config: MCP 服务器配置，包含 command/args/env 等
    """

    type: Literal["mcp"] = Field(default="mcp", frozen=True)
    server_config: dict = Field(
        ...,
        description="MCP 服务器配置，包含 command/args/env 等",
    )


class SkillToggleRequest(BaseModel):
    """切换 Skill 启用状态请求

    用于启用或禁用 toolgroup/mcp 类型的 Skill。
    AgentSkill 始终启用，不可切换。
    """

    is_enabled: bool = Field(
        ...,
        description="目标启用状态：true=启用, false=禁用",
    )


class SkillListResponse(BaseModel):
    """Skill 列表响应"""

    skills: list[Skill] = Field(..., description="Skill 列表")


class ToolInfo(BaseModel):
    """工具信息

    描述一个已注册工具的基本信息。
    """

    name: str = Field(..., description="工具名称")
    description: str = Field(..., description="工具描述")
    group: str = Field(..., description="所属分组")
    source: Literal["function", "mcp_server", "function_group"] = Field(
        ...,
        description="工具来源类型",
    )


class EnabledToolsResponse(BaseModel):
    """当前启用的工具列表响应"""

    tools: list[ToolInfo] = Field(..., description="启用的工具列表")
    agentskill_prompt: str | None = Field(
        default=None,
        description="AgentSkill 组合提示词",
    )


class AddAgentSkillRequest(BaseModel):
    """添加 AgentSkill 请求"""
    skill_dir: str = Field(..., description="AgentSkill 目录路径")


class AddMCPSkillRequest(BaseModel):
    """添加 MCP Skill 请求"""
    name: str = Field(..., description="Skill 名称")
    description: str = Field(..., description="Skill 描述")
    server_config: dict = Field(..., description="MCP 服务器配置")
