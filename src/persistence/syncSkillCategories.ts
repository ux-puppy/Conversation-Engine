import type { Project } from '../schema/entities'
import {
  buildDefaultSkillCategories,
  skillCategoryIdForName,
} from './masterLibrary/buildSkillCategories'
import { mergeById } from './masterLite/sampleFraction'

function mergeBuiltinCategories(
  existing: Project['skillCategories'],
): Project['skillCategories'] {
  const byId = new Map(existing.map((c) => [c.id, c]))
  for (const d of buildDefaultSkillCategories()) {
    if (!byId.has(d.id)) byId.set(d.id, d)
    else {
      const cur = byId.get(d.id)!
      byId.set(d.id, { ...d, ...cur, id: d.id })
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  )
}

/** Ensure categories exist and skills have categoryId where we know the mapping. */
export function ensureProjectSkillCategories(project: Project): Project {
  const skillCategories = mergeBuiltinCategories(project.skillCategories ?? [])
  const skills = project.skills.map((s) => {
    if (s.categoryId) return s
    const cat = skillCategoryIdForName(s.name)
    return cat ? { ...s, categoryId: cat } : s
  })
  return { ...project, skillCategories, skills }
}

export function skillCategoriesForSkills(
  project: Project,
  skills: Project['skills'],
): Project['skillCategories'] {
  const needed = new Set(
    skills.map((s) => s.categoryId).filter((id): id is string => Boolean(id)),
  )
  return project.skillCategories.filter((c) => needed.has(c.id))
}

export function mergeSkillCategoriesInto(
  project: Project,
  categories: Project['skillCategories'],
): Project['skillCategories'] {
  return mergeById(project.skillCategories, categories)
}