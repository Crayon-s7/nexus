# Nexus Skill 系统规格文档

## 概述

Nexus Skill 系统基于 AgentScope 的 Toolkit 设计，提供工具分组管理（ToolGroup）和 Agent Skill 两种能力：

- **ToolGroup**: 工具函数的分组，可动态激活/停用
- **AgentSkill**: 文件夹形式的技能包，包含 SKILL.md 和配套资源

## AgentScope 核心概念映射

| AgentScope 概念 | Nexus 实现 | 说明 |
|----------------|------------|------|
| `Toolkit` | `SkillManager` | 管理所有 Skill 和工具 |
| `ToolGroup` | `Skill` (type="toolgroup") | 工具分组，可激活/停用 |
| `AgentSkill` | `Skill` (type="agentskill") | 文件夹形式的技能包 |
| `MCP Client` | `Skill` (type="mcp") | MCP 服务器工具集 |
| `basic` group | 始终启用 | 基础工具不可禁用 |

## 功能需求

### 核心功能
1. **Skill 管理**: 列出所有 Skill（内置 ToolGroup + AgentSkill + MCP）
2. **启用/禁用**: ToolGroup 类型 Skill 可动态激活/停用
3. **AgentSkill 加载**: 从文件夹注册技能，自动读取 SKILL.md
4. **MCP 支持**: 注册 MCP 服务器作为 Skill
5. **持久化**: Skill 启用状态保存到 SQLite

### 内置 Skill（ToolGroup）

| Skill ID | 类型 | 名称 | 描述 | 包含工具 |
|----------|------|------|------|----------|
| `code` | toolgroup | 代码执行 | Python 和 Shell 代码执行 | `execute_python_code`, `execute_shell_command` |
| `file` | toolgroup | 文件操作 | 文件查看和管理 | `view_text_file` |
| `web` | toolgroup | 网络请求 | HTTP 请求（预留） | - |

### AgentSkill 结构

```
skills/
├── data-analysis/           # Skill 目录
│   ├── SKILL.md            # 必须：YAML Front Matter + 使用说明
│   ├── analyze_csv.py      # 配套脚本
│   └── templates/          # 配套资源
└── web-scraper/
    ├── SKILL.md
    └── ...
```

**SKILL.md 格式**：
```yaml
---
name: data-analysis
description: 数据分析技能，支持 CSV 处理和数据可视化
---

# 数据分析技能

## 使用方法

1. 使用 `analyze_csv` 工具加载 CSV 文件
2. 使用 `plot_chart` 工具生成图表

## 注意事项

- 支持最大 100MB 的 CSV 文件
- 图表支持 png/svg 格式输出
```

## 数据模型

### 数据库表 (SQLite)

```sql
-- Skill 表：记录所有 Skill 元数据
CREATE TABLE skills (
    id TEXT PRIMARY KEY,           -- Skill 唯一标识
    type TEXT NOT NULL,            -- 'toolgroup' | 'agentskill' | 'mcp'
    name TEXT NOT NULL,            -- 显示名称
    description TEXT,              -- 描述
    icon TEXT DEFAULT '🛠️',        -- 图标 emoji
    is_enabled BOOLEAN DEFAULT 0,  -- 是否启用（仅对 toolgroup/mcp 有效）
    source_path TEXT,              -- AgentSkill 目录路径 / MCP 配置
    config JSON,                   -- MCP 配置等扩展信息
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 内置 Skill 初始化数据
INSERT INTO skills (id, type, name, description, icon, is_enabled) VALUES
('code', 'toolgroup', '代码执行', '执行 Python 和 Shell 代码', '🐍', 1),
('file', 'toolgroup', '文件操作', '查看和管理文件', '📁', 1),
('web', 'toolgroup', '网络请求', 'HTTP 请求和网页抓取', '🌐', 0);

-- 工具映射表：记录 ToolGroup 包含的工具
CREATE TABLE skill_tools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    skill_id TEXT NOT NULL,
    tool_name TEXT NOT NULL,       -- 工具函数名（如 execute_python_code）
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
    UNIQUE(skill_id, tool_name)
);

-- 内置工具映射
INSERT INTO skill_tools (skill_id, tool_name) VALUES
('code', 'execute_python_code'),
('code', 'execute_shell_command'),
('file', 'view_text_file');
```

### Pydantic Schema

```python
from typing import Literal
from pydantic import BaseModel, Field


class Skill(BaseModel):
    """Skill 模型"""
    id: str
    type: Literal["toolgroup", "agentskill", "mcp"]
    name: str
    description: str
    icon: str = "🛠️"
    is_enabled: bool = False
    source_path: str | None = None  # AgentSkill 目录或 MCP 配置
    config: dict = Field(default_factory=dict)


class SkillToggleRequest(BaseModel):
    """切换 Skill 启用状态请求"""
    is_enabled: bool


class SkillListResponse(BaseModel):
    """Skill 列表响应"""
    skills: list[Skill]


class AddAgentSkillRequest(BaseModel):
    """添加 AgentSkill 请求"""
    skill_dir: str  # AgentSkill 目录路径


class AddMCPSkillRequest(BaseModel):
    """添加 MCP Skill 请求"""
    name: str
    description: str
    server_config: dict  # MCP 服务器配置
```

## API 接口

| 方法 | 路径 | 描述 | 请求/响应 |
|------|------|------|-----------|
| GET | `/skills` | 获取所有 Skill 列表 | `SkillListResponse` |
| GET | `/skills/{id}` | 获取单个 Skill 详情 | `Skill` |
| POST | `/skills/{id}/toggle` | 切换启用状态 | `SkillToggleRequest` → `Skill` |
| DELETE | `/skills/{id}` | 删除 Skill（仅自定义） | - |
| POST | `/skills/agentskill` | 添加 AgentSkill | `AddAgentSkillRequest` → `Skill` |
| POST | `/skills/mcp` | 添加 MCP Skill | `AddMCPSkillRequest` → `Skill` |
| GET | `/skills/enabled/tools` | 获取当前启用的所有工具 | `list[ToolInfo]` |

## 架构设计

### 类结构

```python
# backend/skills/manager.py
class SkillManager:
    """Skill 管理器，封装 AgentScope Toolkit"""

    def __init__(self, db_path: str, toolkit: Toolkit):
        self.db = Database(db_path)
        self.toolkit = toolkit
        self._load_builtin_skills()
        self._load_custom_skills()

    def _load_builtin_skills(self) -> None:
        """初始化内置 ToolGroup"""
        # 从数据库读取启用状态
        # 创建 Toolkit ToolGroup
        # 注册对应工具函数

    def _load_custom_skills(self) -> None:
        """加载自定义 AgentSkill 和 MCP"""
        # 从数据库读取自定义 Skill
        # 注册 AgentSkill 到 Toolkit
        # 连接 MCP 服务器

    def toggle_skill(self, skill_id: str, enabled: bool) -> None:
        """切换 Skill 启用状态"""
        # 更新数据库
        # 更新 Toolkit ToolGroup active 状态

    def get_enabled_tools(self) -> list[RegisteredToolFunction]:
        """获取所有启用的工具（含 basic group）"""

    def add_agent_skill(self, skill_dir: str) -> Skill:
        """添加 AgentSkill"""
        # 验证 SKILL.md
        # 注册到 Toolkit
        # 保存到数据库

    def add_mcp_skill(self, config: dict) -> Skill:
        """添加 MCP Skill"""
        # 创建 MCPClient
        # 注册到 Toolkit
        # 保存到数据库
```

### 工具函数映射

```python
# backend/skills/tool_mapping.py
from agentscope.tool import (
    execute_python_code,
    execute_shell_command,
    view_text_file,
)

# Skill ID -> 工具函数列表映射
BUILTIN_SKILL_TOOLS: dict[str, list[Callable]] = {
    "code": [execute_python_code, execute_shell_command],
    "file": [view_text_file],
    "web": [],  # 预留
}
```

### Agent 工厂集成

```python
# backend/agent_factory.py
def create_agent(
    settings: Settings,
    skill_manager: SkillManager,
) -> ReActAgent:
    toolkit = Toolkit()

    # 1. 注册基础工具（basic group，始终启用）
    # ... 注册基础工具

    # 2. 根据启用的 Skill 创建 ToolGroup
    for skill in skill_manager.get_enabled_toolgroup_skills():
        toolkit.create_tool_group(
            group_name=skill.id,
            description=skill.description,
            active=True,
        )
        # 注册该 Skill 的工具到对应 group
        for tool_func in BUILTIN_SKILL_TOOLS.get(skill.id, []):
            toolkit.register_tool_function(
                tool_func,
                group_name=skill.id,
            )

    # 3. 注册 AgentSkill（通过 Toolkit 自动处理）
    for skill in skill_manager.get_agentskill_skills():
        toolkit.register_agent_skill(skill.source_path)

    # 4. 注册 MCP（通过 Toolkit 自动处理）
    for skill in skill_manager.get_mcp_skills():
        if skill.is_enabled:
            mcp_client = create_mcp_client(skill.config)
            toolkit.register_mcp_client(
                mcp_client,
                group_name=skill.id,
            )

    # 5. 构建 system prompt，包含 AgentSkill 说明
    sys_prompt = build_system_prompt(toolkit)

    return ReActAgent(
        name="Nexus",
        sys_prompt=sys_prompt,
        model=model,
        formatter=formatter,
        toolkit=toolkit,
        memory=InMemoryMemory(),
    )

def build_system_prompt(toolkit: Toolkit) -> str:
    """构建系统提示词，包含 AgentSkill 说明"""
    base_prompt = "你是 Nexus，一个智能电脑助手..."

    # 添加 AgentSkill 提示
    skill_prompt = toolkit.get_agent_skill_prompt()
    if skill_prompt:
        base_prompt += f"\n\n{skill_prompt}"

    return base_prompt
```

## 前端设计

### Skill 管理页面 (`/skills`)

布局：
```
+----------------------------------------------------------+
|  🛠️ Skill Management        [+ Add AgentSkill] [+ Add MCP] |
+----------------------------------------------------------+
|                                                          |
|  Built-in Skills                                        |
|  +------------------+------------------+----------------+|
|  | 🐍 Code          | 📁 File          | 🌐 Web          ||
|  | Execute Python   | File operations  | HTTP requests   ||
|  | & Shell          |                  | (Coming soon)   ||
|  | [Toggle: ON]     | [Toggle: ON]     | [Toggle: OFF]   ||
|  +------------------+------------------+----------------+|
|                                                          |
|  Agent Skills                                           |
|  +------------------+------------------+----------------+|
|  | 📊 Data Analysis | 🕷️ Web Scraper   | [+ Add New]     ||
|  | CSV processing   | Extract web data |                 ||
|  | (AgentSkill)     | (AgentSkill)     |                 ||
|  | [Remove]         | [Remove]         |                 ||
|  +------------------+------------------+----------------+|
|                                                          |
|  MCP Servers                                            |
|  +------------------+------------------+----------------+|
|  | 🔌 SQLite        | 🔌 GitHub        | [+ Add MCP]     ||
|  | Query databases  | Repo operations  |                 ||
|  | [Toggle: ON]     | [Toggle: OFF]    |                 ||
|  +------------------+------------------+----------------+|
|                                                          |
+----------------------------------------------------------+
```

组件：
- `SkillGrid` - 按分类展示 Skill 卡片
- `SkillCard` - 单个 Skill 展示（图标、名称、描述、开关/操作按钮）
- `AddAgentSkillDialog` - 添加 AgentSkill 弹窗（选择目录）
- `AddMCPSkillDialog` - 添加 MCP 弹窗（输入配置 JSON）

## 边界情况

1. **AgentSkill 验证失败**: SKILL.md 格式错误时返回明确错误信息
2. **MCP 连接失败**: 记录错误日志，Skill 标记为不可用
3. **所有 ToolGroup 禁用**: Agent 仅保留 basic 工具，降级为纯对话模式
4. **重复 Skill ID**: 自定义 Skill 不能覆盖内置 Skill，返回 409 错误
5. **工具名冲突**: 不同 Skill 中同名工具，后加载的跳过或重命名

## 实现步骤

### Phase 1: 基础架构
1. 数据库表设计和初始化
2. SkillManager 类实现
3. 工具函数映射

### Phase 2: API 实现
1. Skill CRUD API
2. 切换启用状态 API
3. AgentSkill 和 MCP 注册 API

### Phase 3: Agent 集成
1. 修改 Agent 工厂
2. 动态加载工具
3. AgentSkill 提示集成

### Phase 4: 前端
1. Skill 管理页面
2. 添加 Skill 弹窗
3. 与聊天界面集成

## 扩展计划

1. **Skill 市场**: 导入/导出 Skill 配置 JSON
2. **参数配置**: 为 ToolGroup 提供可配置参数（如 Python 超时时间）
3. **Skill 版本**: 支持 AgentSkill 版本管理
4. **权限控制**: 不同用户/会话可启用不同 Skill
