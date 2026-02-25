"""Nexus FastAPI 应用。

包含聊天 API 和 Skill 管理 API。
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from agentscope.tool import Toolkit
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.agent_factory import (
    create_agent,
    to_agent_message,
    to_memory_messages,
)
from backend.config import load_settings
from backend.schemas import ChatRequest, ChatResponse
from backend.skills.manager import SkillManager
from backend.skills.schemas import (
    AddAgentSkillRequest,
    AddMCPSkillRequest,
    Skill,
    SkillToggleRequest,
)

# Global skill manager instance
skill_manager: SkillManager | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理。"""
    global skill_manager

    # 启动时初始化 SkillManager
    db_path = os.environ.get("NEXUS_DB_PATH", "/tmp/nexus_skills.db")
    toolkit = Toolkit()
    skill_manager = SkillManager(db_path, toolkit)
    await skill_manager.initialize()

    yield

    # 关闭时清理
    skill_manager = None


app = FastAPI(title="Nexus Backend", lifespan=lifespan)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    """聊天接口。"""
    if not req.messages:
        raise HTTPException(status_code=400, detail="messages 不能为空")

    last = req.messages[-1]
    if last.role != "user":
        raise HTTPException(status_code=400, detail="最后一条消息必须是 user")

    # 使用带 SkillManager 的 Agent 创建
    agent = create_agent(load_settings(), skill_manager)
    history = req.messages[:-1]
    if history:
        await agent.memory.add(to_memory_messages(history))

    reply = await agent(to_agent_message(last))
    content = (
        reply.get_text_content()
        if hasattr(reply, "get_text_content")
        else str(reply)
    )
    return ChatResponse(content=content or "")


@app.get("/health")
async def health() -> dict[str, str]:
    """健康检查接口。"""
    return {"status": "ok"}


# ===== Skill API =====


@app.get("/skills", response_model=list[Skill])
async def get_skills() -> list[Skill]:
    """获取所有 Skill 列表。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")
    return skill_manager.get_all_skills()


@app.get("/skills/{skill_id}", response_model=Skill)
async def get_skill(skill_id: str) -> Skill:
    """获取单个 Skill 详情。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")

    skill = skill_manager.get_skill(skill_id)
    if not skill:
        raise HTTPException(status_code=404, detail=f"Skill '{skill_id}' not found")
    return skill


@app.post("/skills/{skill_id}/toggle", response_model=Skill)
async def toggle_skill_endpoint(
    skill_id: str,
    req: SkillToggleRequest,
) -> Skill:
    """切换 Skill 启用状态。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")

    try:
        return await skill_manager.toggle_skill(skill_id, req.is_enabled)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/skills/{skill_id}")
async def delete_skill_endpoint(skill_id: str) -> dict[str, bool]:
    """删除 Skill（仅自定义 Skill）。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")

    try:
        success = await skill_manager.delete_skill(skill_id)
        if not success:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot delete built-in skill '{skill_id}'",
            )
        return {"success": True}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/skills/agentskill", response_model=Skill)
async def add_agent_skill_endpoint(req: AddAgentSkillRequest) -> Skill:
    """添加 AgentSkill。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")

    try:
        return await skill_manager.add_agent_skill(req.skill_dir)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/skills/mcp", response_model=Skill)
async def add_mcp_skill_endpoint(req: AddMCPSkillRequest) -> Skill:
    """添加 MCP Skill。"""
    if not skill_manager:
        raise HTTPException(status_code=503, detail="Skill manager not ready")

    skill = await skill_manager.add_mcp_skill(
        name=req.name,
        description=req.description,
        server_config=req.server_config,
    )
    return skill
