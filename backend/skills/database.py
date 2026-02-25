"""Skill 数据库操作模块。"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

from backend.skills.schemas import Skill, SkillType


class SkillDatabase:
    """Skill 数据库操作类。

    管理 SQLite 数据库的初始化、查询和更新操作。
    """

    def __init__(self, db_path: str) -> None:
        """初始化数据库连接。

        Args:
            db_path: SQLite 数据库文件路径
        """
        self.db_path = db_path
        self._init_db()

    def _init_db(self) -> None:
        """初始化数据库表结构。"""
        with sqlite3.connect(self.db_path) as conn:
            # 创建 skills 表
            conn.execute("""
                CREATE TABLE IF NOT EXISTS skills (
                    id TEXT PRIMARY KEY,
                    type TEXT NOT NULL,
                    name TEXT NOT NULL,
                    description TEXT DEFAULT '',
                    icon TEXT DEFAULT '🛠️',
                    is_enabled BOOLEAN DEFAULT 0,
                    is_builtin BOOLEAN DEFAULT 0,
                    source_path TEXT,
                    config TEXT DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # 创建 skill_tools 表
            conn.execute("""
                CREATE TABLE IF NOT EXISTS skill_tools (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    skill_id TEXT NOT NULL,
                    tool_name TEXT NOT NULL,
                    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
                    UNIQUE(skill_id, tool_name)
                )
            """)

            # 插入内置 Skill 初始数据
            self._init_builtin_skills(conn)

    def _init_builtin_skills(self, conn: sqlite3.Connection) -> None:
        """初始化内置 Skill 数据。"""
        builtin_skills = [
            ("code", "toolgroup", "代码执行", "执行 Python 和 Shell 代码", "🐍", 1),
            ("file", "toolgroup", "文件操作", "查看和管理文件", "📁", 1),
            ("web", "toolgroup", "网络请求", "HTTP 请求和网页抓取", "🌐", 0),
        ]

        # 检查是否已有内置 Skill
        cursor = conn.execute(
            "SELECT COUNT(*) FROM skills WHERE is_builtin = 1"
        )
        count = cursor.fetchone()[0]

        if count == 0:
            for skill in builtin_skills:
                conn.execute(
                    """INSERT INTO skills
                        (id, type, name, description, icon, is_enabled, is_builtin)
                        VALUES (?, ?, ?, ?, ?, ?, 1)""",
                    skill,
                )

            # 插入工具映射
            tool_mappings = [
                ("code", "execute_python_code"),
                ("code", "execute_shell_command"),
                ("file", "view_text_file"),
            ]
            for skill_id, tool_name in tool_mappings:
                conn.execute(
                    "INSERT INTO skill_tools (skill_id, tool_name) VALUES (?, ?)",
                    (skill_id, tool_name),
                )

    def get_all_skills(self) -> list[Skill]:
        """获取所有 Skill。"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT * FROM skills ORDER BY is_builtin DESC, id"
            )
            rows = cursor.fetchall()
            return [self._row_to_skill(row) for row in rows]

    def get_skill(self, skill_id: str) -> Skill | None:
        """获取单个 Skill。"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT * FROM skills WHERE id = ?", (skill_id,)
            )
            row = cursor.fetchone()
            return self._row_to_skill(row) if row else None

    def toggle_skill(self, skill_id: str, is_enabled: bool) -> Skill | None:
        """切换 Skill 启用状态。"""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                """UPDATE skills
                   SET is_enabled = ?, updated_at = CURRENT_TIMESTAMP
                   WHERE id = ?""",
                (is_enabled, skill_id),
            )
            conn.commit()
        return self.get_skill(skill_id)

    def add_skill(self, skill: Skill) -> Skill:
        """添加新 Skill。"""
        with sqlite3.connect(self.db_path) as conn:
            try:
                conn.execute(
                    """INSERT INTO skills
                        (id, type, name, description, icon, is_enabled,
                         is_builtin, source_path, config)
                        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)""",
                    (
                        skill.id,
                        skill.type,
                        skill.name,
                        skill.description,
                        skill.icon,
                        skill.is_enabled,
                        skill.source_path,
                        json.dumps(skill.config),
                    ),
                )
                conn.commit()
            except sqlite3.IntegrityError as e:
                raise ValueError(f"Skill ID '{skill.id}' already exists") from e
        return self.get_skill(skill.id)

    def delete_skill(self, skill_id: str) -> bool:
        """删除 Skill（仅自定义 Skill）。"""
        with sqlite3.connect(self.db_path) as conn:
            # 检查是否为内置 Skill
            cursor = conn.execute(
                "SELECT is_builtin FROM skills WHERE id = ?", (skill_id,)
            )
            row = cursor.fetchone()
            if not row:
                return False
            if row[0]:
                return False  # 内置 Skill 不能删除

            conn.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
            conn.commit()
            return True

    def get_enabled_skill_ids(self) -> list[str]:
        """获取所有启用的 Skill ID 列表。"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute(
                "SELECT id FROM skills WHERE is_enabled = 1"
            )
            return [row[0] for row in cursor.fetchall()]

    def get_skill_tools(self, skill_id: str) -> list[str]:
        """获取 Skill 包含的工具名称列表。"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute(
                "SELECT tool_name FROM skill_tools WHERE skill_id = ?",
                (skill_id,),
            )
            return [row[0] for row in cursor.fetchall()]

    def _row_to_skill(self, row: sqlite3.Row) -> Skill:
        """将数据库行转换为 Skill 对象。"""
        return Skill(
            id=row["id"],
            type=row["type"],
            name=row["name"],
            description=row["description"] or "",
            icon=row["icon"] or "🛠️",
            is_enabled=bool(row["is_enabled"]),
            source_path=row["source_path"],
            config=json.loads(row["config"]) if row["config"] else {},
        )
