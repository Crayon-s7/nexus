/**
 * Skill 系统类型定义
 *
 * 与 AgentScope Toolkit 概念对齐：
 * - ToolGroup: 工具函数分组，可激活/停用
 * - AgentSkill: 文件夹形式的技能包（SKILL.md）
 * - MCP: MCP 服务器工具集
 */

/** Skill 类型 */
export type SkillType = 'toolgroup' | 'agentskill' | 'mcp'

/** Skill 数据模型 */
export interface Skill {
  /** Skill 唯一标识 */
  id: string
  /** Skill 类型 */
  type: SkillType
  /** 显示名称 */
  name: string
  /** 描述 */
  description: string
  /** 图标（emoji） */
  icon: string
  /** 是否启用（仅 toolgroup/mcp 有效） */
  isEnabled: boolean
  /** AgentSkill 目录路径 / MCP 配置 */
  sourcePath?: string
  /** 扩展配置 */
  config: Record<string, unknown>
  /** 创建时间 */
  createdAt?: string
  /** 更新时间 */
  updatedAt?: string
}

/** 切换 Skill 启用状态请求 */
export interface SkillToggleRequest {
  isEnabled: boolean
}

/** Skill 列表响应 */
export interface SkillListResponse {
  skills: Skill[]
}

/** 添加 AgentSkill 请求 */
export interface AddAgentSkillRequest {
  /** AgentSkill 目录路径 */
  skillDir: string
}

/** MCP 服务器传输配置 */
export interface MCPTransportConfig {
  /** 传输类型 */
  type: 'stdio' | 'sse'
  /** stdio 命令（type=stdio 时必需） */
  command?: string
  /** stdio 参数 */
  args?: string[]
  /** SSE 端点 URL（type=sse 时必需） */
  url?: string
}

/** MCP 服务器配置 */
export interface MCPServerConfig {
  /** 传输配置 */
  transport: MCPTransportConfig
  /** 自动启用 */
  autoEnable?: boolean
}

/** 添加 MCP Skill 请求 */
export interface AddMCPSkillRequest {
  /** Skill 名称 */
  name: string
  /** Skill 描述 */
  description: string
  /** MCP 服务器配置 */
  serverConfig: MCPServerConfig
}

/** 工具信息 */
export interface ToolInfo {
  /** 工具名称 */
  name: string
  /** 工具描述 */
  description: string
  /** 所属 Skill ID */
  skillId: string
  /** 所属分组 */
  group: string
}

/** 启用的工具列表响应 */
export interface EnabledToolsResponse {
  tools: ToolInfo[]
}

/** Skill 分类（前端展示用） */
export interface SkillCategory {
  /** 分类 ID */
  id: string
  /** 分类名称 */
  name: string
  /** 分类描述 */
  description: string
  /** 该分类下的 Skills */
  skills: Skill[]
}
