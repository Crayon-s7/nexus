/**
 * Skill 管理页面
 *
 * 展示和管理所有 Skill（内置 ToolGroup、AgentSkill、MCP）
 */

'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Skill, SkillCategory } from '@/types/skill'
import {
  addAgentSkill,
  addMCPSkill,
  deleteSkill,
  getSkills,
  toggleSkill,
} from '@/lib/skill-api'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AddAgentSkillDialog } from '@/components/skill/AddAgentSkillDialog'
import { AddMCPSkillDialog } from '@/components/skill/AddMCPSkillDialog'
import { SkillGrid } from '@/components/skill/SkillGrid'

/**
 * 按类型分组 Skill
 */
function groupSkillsByType(skills: Skill[]): SkillCategory[] {
  const groups: Record<string, SkillCategory> = {
    builtin: {
      id: 'builtin',
      name: 'Built-in Skills',
      description: 'Pre-configured tool groups',
      skills: [],
    },
    agentskill: {
      id: 'agentskill',
      name: 'Agent Skills',
      description: 'Folder-based skills with SKILL.md',
      skills: [],
    },
    mcp: {
      id: 'mcp',
      name: 'MCP Servers',
      description: 'Model Context Protocol servers',
      skills: [],
    },
  }

  for (const skill of skills) {
    if (skill.type === 'toolgroup') {
      groups.builtin.skills.push(skill)
    } else if (skill.type === 'agentskill') {
      groups.agentskill.skills.push(skill)
    } else if (skill.type === 'mcp') {
      groups.mcp.skills.push(skill)
    }
  }

  return Object.values(groups).filter((g) => g.skills.length > 0)
}

/**
 * Skill 管理页面
 */
export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isToggling, setIsToggling] = useState<string | null>(null)
  const [showAddAgentSkill, setShowAddAgentSkill] = useState(false)
  const [showAddMCP, setShowAddMCP] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadSkills = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await getSkills()
      setSkills(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load skills')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSkills()
  }, [loadSkills])

  const handleToggleSkill = useCallback(
    async (id: string, enabled: boolean) => {
      try {
        setIsToggling(id)
        await toggleSkill(id, enabled)
        setSkills((prev) =>
          prev.map((s) => (s.id === id ? { ...s, isEnabled: enabled } : s)),
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to toggle skill')
      } finally {
        setIsToggling(null)
      }
    },
    [],
  )

  const handleRemoveSkill = useCallback(
    async (id: string) => {
      if (!confirm('Are you sure you want to remove this skill?')) {
        return
      }
      try {
        await deleteSkill(id)
        setSkills((prev) => prev.filter((s) => s.id !== id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to remove skill')
      }
    },
    [],
  )

  const handleAddAgentSkill = useCallback(
    async (skillDir: string) => {
      try {
        await addAgentSkill(skillDir)
        setShowAddAgentSkill(false)
        await loadSkills()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to add skill')
        throw err
      }
    },
    [loadSkills],
  )

  const handleAddMCPSkill = useCallback(
    async (request: Parameters<typeof addMCPSkill>[0]) => {
      try {
        await addMCPSkill(request)
        setShowAddMCP(false)
        await loadSkills()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to add MCP')
        throw err
      }
    },
    [loadSkills],
  )

  const categories = useMemo(() => groupSkillsByType(skills), [skills])

  return (
    <div className="flex h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* 左侧边栏：与 Chat 一致 */}
      <aside className="flex w-[260px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-panel)]">
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Chats
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--accent)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              Connected
            </span>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-2">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <span className="text-[var(--text-muted)]">💬</span>
            当前对话
          </Link>
          <Link
            href="/skills"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)]"
          >
            <span className="text-[var(--text-muted)]">🛠</span>
            管理 Skills
          </Link>
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <ThemeToggle />
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[var(--text-primary)]">
                Skill Management
              </h1>
              <p className="mt-2 text-[var(--text-secondary)]">
                Manage tools and skills for your AI assistant
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowAddAgentSkill(true)}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] transition-colors"
              >
                + Add AgentSkill
              </button>
              <button
                onClick={() => setShowAddMCP(true)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-panel)] px-4 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                + Add MCP
              </button>
            </div>
          </div>

          {error && (
            <div
              className="mb-6 rounded-xl border border-[var(--border)] p-4"
              style={{
                backgroundColor: 'var(--error-bg)',
                color: 'var(--error-text)',
              }}
            >
              {error}
              <button
                onClick={() => setError(null)}
                className="ml-2 text-sm underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <SkillGrid
            categories={categories}
            isLoading={isLoading}
            onToggleSkill={handleToggleSkill}
            onRemoveSkill={handleRemoveSkill}
          />
        </div>
      </main>

      <AddAgentSkillDialog
        isOpen={showAddAgentSkill}
        onClose={() => setShowAddAgentSkill(false)}
        onAdd={handleAddAgentSkill}
      />
      <AddMCPSkillDialog
        isOpen={showAddMCP}
        onClose={() => setShowAddMCP(false)}
        onAdd={handleAddMCPSkill}
      />
    </div>
  )
}
