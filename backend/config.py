"""后端配置与启动前初始化。"""

from __future__ import annotations

import os
from dataclasses import dataclass

import dotenv


@dataclass(frozen=True)
class Settings:
    dashscope_api_key: str
    model_name: str = "qwen-max"


def load_settings() -> Settings:
    dotenv.load_dotenv()
    api_key = os.environ.get("DASHSCOPE_API_KEY")
    if not api_key:
        raise RuntimeError("请设置环境变量 DASHSCOPE_API_KEY")
    return Settings(
        dashscope_api_key=api_key,
        model_name=os.environ.get("NEXUS_MODEL", "qwen-max"),
    )