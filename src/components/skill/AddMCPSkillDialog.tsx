/**
 * 添加 MCP Skill 弹窗
 *
 * 用于配置 MCP 服务器并添加
 */

'use client'

import { useState } from 'react'
import type { AddMCPSkillRequest } from '@/types/skill'

interface AddMCPSkillDialogProps {
  /** 是否打开 */
  isOpen: boolean
  /** 关闭回调 */
  onClose: () => void
  /** 确认添加回调 */
  onAdd: (request: AddMCPSkillRequest) => Promise<void>
  /** 是否正在加载 */
  isLoading?: boolean
}

/**
 * 添加 MCP Skill 弹窗
 */
export function AddMCPSkillDialog({
  isOpen,
  onClose,
  onAdd,
  isLoading = false,
}: AddMCPSkillDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [configJson, setConfigJson] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!name.trim() || !description.trim()) {
      setError('Please fill in all fields')
      return
    }

    let serverConfig: Record<string, unknown>
    try {
      serverConfig = configJson.trim()
        ? JSON.parse(configJson)
        : { transport: { type: 'stdio', command: '', args: [] } }
    } catch {
      setError('Invalid JSON in server config')
      return
    }

    try {
      await onAdd({
        name: name.trim(),
        description: description.trim(),
        serverConfig: serverConfig as unknown as AddMCPSkillRequest['serverConfig'],
      })
      setName('')
      setDescription('')
      setConfigJson('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add MCP')
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setName('')
      setDescription('')
      setConfigJson('')
      setError(null)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div
        className="w-full max-w-lg rounded-xl p-6 shadow-xl"
        style={{ backgroundColor: 'var(--bg-panel)' }}
      >
        <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
          Add MCP Server
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., SQLite, GitHub"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              disabled={isLoading}
            />
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this MCP server do?"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              disabled={isLoading}
            />
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Server Config (JSON)
            </label>
            <textarea
              value={configJson}
              onChange={(e) => setConfigJson(e.target.value)}
              placeholder={`{\n  "transport": {\n    "type": "stdio",\n    "command": "npx",\n    "args": ["-y", "@modelcontextprotocol/server-sqlite"]\n  }\n}`}
              rows={6}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              disabled={isLoading}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              MCP server configuration in JSON format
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
              {isLoading ? 'Adding...' : 'Add MCP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
