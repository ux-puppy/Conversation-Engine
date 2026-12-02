import type { Project } from '../schema/entities'

/** Distinct tags used across interests, actions, dialogue, and trait modifiers. */
export function collectProjectTagSuggestions(project: Project): string[] {
  const tags = new Set<string>()
  for (const i of project.interests) {
    for (const t of i.tags) tags.add(t)
  }
  for (const a of project.dialogueActs) {
    for (const t of a.tags) tags.add(t)
  }
  for (const d of project.dialogueLines) {
    for (const t of d.tags) tags.add(t)
  }
  for (const t of project.traits) {
    for (const m of t.modifiers) {
      for (const tag of m.appliesToTags ?? []) tags.add(tag)
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b))
}