import type { Project } from '../schema/entities'
import type { MutableConversationState } from './effects'

export function applyConversationState(
  project: Project,
  state: MutableConversationState,
): void {
  const ai = project.characters.findIndex((c) => c.id === state.actor.id)
  const ti = project.characters.findIndex((c) => c.id === state.target.id)
  if (ai >= 0) project.characters[ai] = state.actor
  if (ti >= 0) project.characters[ti] = state.target

  const upsert = (rel: typeof state.relationshipAb) => {
    const idx = project.relationships.findIndex((r) => r.id === rel.id)
    if (idx >= 0) project.relationships[idx] = rel
    else project.relationships.push(rel)
  }
  upsert(state.relationshipAb)
  upsert(state.relationshipBa)
}