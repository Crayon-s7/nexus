/**
 * 添加 AgentSkill 弹窗
 *
 * 用于输入 AgentSkill 目录路径并添加
 */

'use client'

import { useState } from 'react'

interface AddAgentSkillDialogProps {
  /** 是否打开 */
  isOpen: boolean
  /** 关闭回调 */
  onClose: () => void
  /** 确认添加回调 */
  onAdd: (skillDir: string) => Promise<void>
  /** 是否正在加载 */
  isLoading?: boolean
}

/**
 * 添加 AgentSkill 弹窗
 */
export function AddAgentSkillDialog({
  isOpen,
  onClose,
  onAdd,
  isLoading = false,
}: AddAgentSkillDialogProps) {
  const [skillDir, setSkillDir] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!skillDir.trim()) {
      setError('Please enter a directory path')
      return
    }

    try {
      await onAdd(skillDir.trim())
      setSkillDir('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add skill')
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setSkillDir('')
      setError(null)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div
        className="w-full max-w-md rounded-xl p-6 shadow-xl"
        style={{ backgroundColor: 'var(--bg-panel)' }}
      >
        <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
          Add AgentSkill
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Skill Directory Path
            </label>
            <input
              type="text"
              value={skillDir}
              onChange={(e) => setSkillDir(e.target.value)}
              placeholder="/path/to/skill/directory"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              disabled={isLoading}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Directory must contain a SKILL.md file
            </p>
          </div>

          {error && (
            <div
              className="mb-4 rounded-lg p-2 text-sm"
              style={{
                backgroundColor: 'var(--error-bg)',
                color: 'var(--error-text)',
              }}
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="rounded-lg px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {isLoading ? 'Adding...' : 'Add Skill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
