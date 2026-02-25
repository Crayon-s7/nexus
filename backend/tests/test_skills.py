"""
Skill 系统测试

完整的单元测试和集成测试
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.skills.database import SkillDatabase
from backend.skills.schemas import Skill, SkillCreate
from backend.skills.manager import SkillManager
from backend.skills.tool_mapping import is_builtin_skill, get_tools_for_skill
from agentscope.tool import Toolkit


class TestDatabase:
    """数据库操作测试"""

    @pytest.fixture
    def db(self):
        """创建临时数据库"""
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
            db_path = f.name
        database = SkillDatabase(db_path)
        yield database
        os.unlink(db_path)

    def test_init_creates_tables(self, db: SkillDatabase):
        """测试初始化创建表结构"""
        # 验证表已创建
        skills = db.get_all_skills()
        assert len(skills) == 3  # 内置 3 个 Skill

    def test_get_all_skills_returns_builtin(self, db: SkillDatabase):
        """测试获取所有 Skill 包含内置 Skill"""
        skills = db.get_all_skills()
        skill_ids = {s.id for s in skills}
        assert "code" in skill_ids
        assert "file" in skill_ids
        assert "web" in skill_ids

    def test_get_skill_by_id(self, db: SkillDatabase):
        """测试根据 ID 获取 Skill"""
        skill = db.get_skill("code")
        assert skill is not None
        assert skill.id == "code"
        assert skill.type == "toolgroup"
        assert skill.name == "代码执行"

    def test_get_skill_not_found(self, db: SkillDatabase):
        """测试获取不存在的 Skill"""
        skill = db.get_skill("nonexistent")
        assert skill is None

    def test_toggle_skill(self, db: SkillDatabase):
        """测试切换 Skill 启用状态"""
        # 初始状态：code 启用
        skill = db.get_skill("code")
        assert skill.is_enabled is True

        # 禁用
        updated = db.toggle_skill("code", False)
        assert updated is not None

        skill = db.get_skill("code")
        assert skill.is_enabled is False

    def test_add_skill(self, db: SkillDatabase):
        """测试添加自定义 Skill"""
        skill = Skill(
            id="custom-skill",
            type="agentskill",
            name="自定义技能",
            description="测试技能",
            source_path="/path/to/skill",
            is_enabled=False,
        )
        result = db.add_skill(skill)

        assert result.id == "custom-skill"
        assert result.type == "agentskill"
        assert result.is_enabled is False

    def test_add_skill_duplicate_id(self, db: SkillDatabase):
        """测试添加重复 ID 的 Skill 失败"""
        skill = Skill(
            id="custom-skill",
            type="agentskill",
            name="自定义技能",
            description="测试",
            is_enabled=False,
        )
        db.add_skill(skill)

        # 再次添加相同 ID 应该报错
        with pytest.raises(ValueError, match="already exists"):
            db.add_skill(skill)

    def test_delete_custom_skill(self, db: SkillDatabase):
        """测试删除自定义 Skill"""
        # 创建自定义 Skill
        skill = Skill(
            id="to-delete",
            type="agentskill",
            name="待删除",
            description="测试",
            is_enabled=False,
        )
        db.add_skill(skill)

        # 删除
        deleted = db.delete_skill("to-delete")
        assert deleted is True

        # 验证已删除
        skill = db.get_skill("to-delete")
        assert skill is None

    def test_delete_builtin_skill_fails(self, db: SkillDatabase):
        """测试删除内置 Skill 失败"""
        deleted = db.delete_skill("code")
        assert deleted is False

    def test_get_enabled_skill_ids(self, db: SkillDatabase):
        """测试获取启用的 Skill ID 列表"""
        # 初始：code 和 file 启用
        enabled = db.get_enabled_skill_ids()
        assert "code" in enabled
        assert "file" in enabled
        assert "web" not in enabled

        # 禁用 code
        db.toggle_skill("code", False)
        enabled = db.get_enabled_skill_ids()
        assert "code" not in enabled


class TestSkillManager:
    """SkillManager 测试"""

    @pytest.fixture
    def manager(self):
        """创建 SkillManager 实例"""
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
            db_path = f.name
        toolkit = Toolkit()
        manager = SkillManager(db_path, toolkit)
        yield manager
        os.unlink(db_path)

    def test_initialize_loads_builtin_skills(self, manager: SkillManager):
        """测试初始化加载内置 Skill"""
        import asyncio
        asyncio.run(manager.initialize())

        skills = manager.get_all_skills()
        skill_ids = {s.id for s in skills}
        assert "code" in skill_ids
        assert "file" in skill_ids
        assert "web" in skill_ids

    def test_toggle_skill(self, manager: SkillManager):
        """测试切换 Skill 启用状态"""
        import asyncio
        asyncio.run(manager.initialize())

        # 切换 web skill 为启用
        skill = asyncio.run(manager.toggle_skill("web", True))
        assert skill.is_enabled is True

        # 再次切换为禁用
        skill = asyncio.run(manager.toggle_skill("web", False))
        assert skill.is_enabled is False

    def test_toggle_nonexistent_skill(self, manager: SkillManager):
        """测试切换不存在的 Skill 报错"""
        import asyncio
        asyncio.run(manager.initialize())

        with pytest.raises(ValueError, match="not found"):
            asyncio.run(manager.toggle_skill("nonexistent", True))

    def test_get_enabled_tools(self, manager: SkillManager):
        """测试获取启用的工具"""
        # 默认 code 和 file 启用
        tools = manager.get_enabled_tools()
        assert len(tools) > 0

    def test_get_agentskill_prompt_empty(self, manager: SkillManager):
        """测试无 AgentSkill 时返回 None"""
        prompt = manager.get_agentskill_prompt()
        assert prompt is None


class TestToolMapping:
    """工具映射测试"""

    def test_is_builtin_skill(self):
        """测试内置 Skill 识别"""
        assert is_builtin_skill("code") is True
        assert is_builtin_skill("file") is True
        assert is_builtin_skill("web") is True
        assert is_builtin_skill("custom") is False

    def test_get_tools_for_skill(self):
        """测试获取 Skill 工具"""
        code_tools = get_tools_for_skill("code")
        assert len(code_tools) == 2  # execute_python_code, execute_shell_command

        file_tools = get_tools_for_skill("file")
        assert len(file_tools) == 1  # view_text_file

        web_tools = get_tools_for_skill("web")
        assert len(web_tools) == 0  # 预留

        unknown_tools = get_tools_for_skill("unknown")
        assert len(unknown_tools) == 0


class TestSkillAPI:
    """Skill API 集成测试"""

    @pytest.fixture
    def client(self):
        """创建 FastAPI 测试客户端"""
        from backend.app import app

        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
            db_path = f.name

        # 设置测试数据库路径
        os.environ["NEXUS_DB_PATH"] = db_path

        with TestClient(app) as client:
            yield client

        # 清理
        if os.path.exists(db_path):
            os.unlink(db_path)

    def test_get_skills_list(self, client: TestClient):
        """测试获取 Skill 列表 API"""
        response = client.get("/skills")
        assert response.status_code == 200

        skills = response.json()
        assert len(skills) == 3

        skill_ids = {s["id"] for s in skills}
        assert "code" in skill_ids
        assert "file" in skill_ids
        assert "web" in skill_ids

    def test_get_skill_by_id(self, client: TestClient):
        """测试获取单个 Skill API"""
        response = client.get("/skills/code")
        assert response.status_code == 200

        skill = response.json()
        assert skill["id"] == "code"
        assert skill["type"] == "toolgroup"

    def test_get_skill_not_found(self, client: TestClient):
        """测试获取不存在的 Skill API"""
        response = client.get("/skills/nonexistent")
        assert response.status_code == 404

    def test_toggle_skill_api(self, client: TestClient):
        """测试切换 Skill API"""
        # 获取初始状态
        response = client.get("/skills/web")
        initial = response.json()
        initial_state = initial["is_enabled"]

        # 切换状态
        response = client.post("/skills/web/toggle", json={"is_enabled": not initial_state})
        assert response.status_code == 200

        result = response.json()
        assert result["is_enabled"] == (not initial_state)

        # 恢复状态
        response = client.post("/skills/web/toggle", json={"is_enabled": initial_state})
        assert response.status_code == 200

    def test_delete_builtin_skill_fails(self, client: TestClient):
        """测试删除内置 Skill API 失败"""
        response = client.delete("/skills/code")
        assert response.status_code == 400

        data = response.json()
        assert "detail" in data
