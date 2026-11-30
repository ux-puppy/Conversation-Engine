import { defaultEmotionalState } from '../lib/emotionalFeelings'
import { relationshipDefaultsFromProperties } from '../lib/relationshipProperties'
import type { Project } from '../schema/entities'

export function clearConversationHistory(project: Project): void {
  project.sessions = []
  project.turns = []
}

export function clearMemories(project: Project): void {
  project.memories = []
}

export function resetCharacterEmotionalState(project: Project): void {
  for (const c of project.characters) {
    c.emotionalState = defaultEmotionalState()
  }
}

export function resetRelationships(project: Project): void {
  const defaults = relationshipDefaultsFromProperties(project)
  for (const r of project.relationships) {
    const row = r as Record<string, number | string | string[]>
    for (const [key, value] of Object.entries(defaults)) {
      row[key] = value
    }
    r.narrativeFlags = []
  }
}

export function clearAllPlayData(project: Project): void {
  clearConversationHistory(project)
  clearMemories(project)
  resetCharacterEmotionalState(project)
  resetRelationships(project)
}