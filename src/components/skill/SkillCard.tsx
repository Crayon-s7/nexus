/**
 * Skill 卡片组件
 *
 * 展示单个 Skill 的信息，提供启用/禁用切换或移除操作
 */

'use client'

import type { Skill, SkillType } from '@/types/skill'

interface SkillCardProps {
  /** Skill 数据 */
  skill: Skill
  /** 是否正在加载 */
  isLoading?: boolean
  /** 切换启用状态回调 */
  onToggle?: (id: string, enabled: boolean) => void
  /** 移除 Skill 回调（仅自定义 Skill） */
  onRemove?: (id: string) => void
}

/**
 * 获取 Skill 类型标签
 */
function getSkillTypeLabel(type: SkillType): string {
  const labels: Record<SkillType, string> = {
    toolgroup: '内置',
    agentskill: 'AgentSkill',
    mcp: 'MCP',
  }
  return labels[type] || type
}

/**
 * Skill 卡片组件
 */
export function SkillCard({
  skill,
  isLoading = false,
  onToggle,
  onRemove,
}: SkillCardProps) {
  const canToggle = skill.type === 'toolgroup' || skill.type === 'mcp'
  const canRemove = skill.type !== 'toolgroup'

  return (
    <div
      className="rounded-xl border border-[var(--border)] bg-[var(--bg-panel)] p-4 shadow-[var(--shadow)]"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{skill.icon}</span>
          <div>
            <h3 className="font-semibold text-[var(--text-primary)]">
              {skill.name}
            </h3>
            <span className="text-xs text-[var(--text-muted)]">
              {getSkillTypeLabel(skill.type)}
            </span>
          </div>
        </div>
        {canRemove && onRemove && (
          <button
            onClick={() => onRemove(skill.id)}
            disabled={isLoading}
            className="text-[var(--text-muted)] hover:text-red-500 disabled:opacity-50"
            title="Remove"
          >
            ×
          </button>
        )}
      </div>

      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        {skill.description}
      </p>

      {canToggle && onToggle && (
        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm text-[var(--text-muted)]">
            {skill.isEnabled ? 'Enabled' : 'Disabled'}
          </span>
          <button
            onClick={() => onToggle(skill.id, !skill.isEnabled)}
            disabled={isLoading}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              skill.isEnabled
                ? 'bg-[var(--accent)]'
                : 'bg-[var(--bg-input)]'
            } ${isLoading ? 'opacity-50' : ''}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                skill.isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      )}

      {!canToggle && (
        <div className="mt-4 text-sm text-[var(--text-muted)]">
          Always enabled
        </div>
      )}
    </div>
  )
}
