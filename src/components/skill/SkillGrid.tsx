/**
 * Skill 网格组件
 *
 * 按分类展示 Skill 卡片
 */

'use client'

import type { SkillCategory } from '@/types/skill'
import { SkillCard } from './SkillCard'

interface SkillGridProps {
  /** Skill 分类列表 */
  categories: SkillCategory[]
  /** 是否正在加载 */
  isLoading?: boolean
  /** 切换 Skill 启用状态回调 */
  onToggleSkill?: (id: string, enabled: boolean) => void
  /** 移除 Skill 回调 */
  onRemoveSkill?: (id: string) => void
}

/**
 * Skill 网格组件
 */
export function SkillGrid({
  categories,
  isLoading = false,
  onToggleSkill,
  onRemoveSkill,
}: SkillGridProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[var(--text-muted)]">Loading skills...</div>
      </div>
    )
  }

  if (categories.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[var(--text-muted)]">No skills available</div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {categories.map((category) => (
        <section key={category.id}>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              {category.name}
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              {category.description}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {category.skills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onToggle={onToggleSkill}
                onRemove={onRemoveSkill}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
