"""工具函数映射模块。

定义 Skill ID 到工具函数的映射关系。
"""

from __future__ import annotations

from typing import Callable

# Lazy import agentscope tools
def _get_builtin_tools() -> dict[str, list[Callable]]:
    """获取内置 Skill 的工具函数映射。

    Returns:
        Skill ID -> 工具函数列表 的映射
    """
    from agentscope.tool import (
        execute_python_code,
        execute_shell_command,
        view_text_file,
    )

    return {
        "code": [execute_python_code, execute_shell_command],
        "file": [view_text_file],
        "web": [],
    }


BUILTIN_SKILL_IDS = {"code", "file", "web"}


def get_tools_for_skill(skill_id: str) -> list[Callable]:
    """获取指定 Skill 的工具函数列表。

    Args:
        skill_id: Skill ID

    Returns:
        工具函数列表，Skill 不存在则返回空列表
    """
    tools = _get_builtin_tools()
    return tools.get(skill_id, [])


def is_builtin_skill(skill_id: str) -> bool:
    """检查是否为内置 Skill。

    Args:
        skill_id: Skill ID

    Returns:
        是否为内置 Skill
    """
    return skill_id in BUILTIN_SKILL_IDS
