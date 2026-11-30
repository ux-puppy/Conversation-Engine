import type {
  Character,
  Project,
  Relationship,
  StateEffect,
} from '../schema/entities'

export type MutableConversationState = {
  actor: Character
  target: Character
  relationshipAb: Relationship
  relationshipBa: Relationship
}

function clampField(field: string, value: number): number {
  switch (field) {
    case 'mood':
      return Math.max(-100, Math.min(100, value))
    case 'energy':
    case 'socialBattery':
    case 'trust':
    case 'familiarity':
      return Math.max(0, Math.min(100, value))
    case 'affinity':
      return Math.max(-100, Math.min(100, value))
    default:
      return value
  }
}

function readNumeric(
  state: MutableConversationState,
  who: StateEffect['who'],
  field: string,
): number {
  if (who === 'actor') {
    if (field in state.actor.emotionalState) {
      return (state.actor.emotionalState as Record<string, number>)[field]
    }
  }
  if (who === 'target') {
    if (field in state.target.emotionalState) {
      return (state.target.emotionalState as Record<string, number>)[field]
    }
  }
  if (who === 'relationship_ab') {
    const rel = state.relationshipAb
    if (field === 'affinity') return rel.affinity
    if (field === 'trust') return rel.trust
    if (field === 'familiarity') return rel.familiarity
    return 0
  }
  if (who === 'relationship_ba') {
    const rel = state.relationshipBa
    if (field === 'affinity') return rel.affinity
    if (field === 'trust') return rel.trust
    if (field === 'familiarity') return rel.familiarity
    return 0
  }
  return 0
}

function writeNumeric(
  state: MutableConversationState,
  who: StateEffect['who'],
  field: string,
  value: number,
): void {
  const v = clampField(field, value)
  if (who === 'actor' && field in state.actor.emotionalState) {
    ;(state.actor.emotionalState as Record<string, number>)[field] = v
  } else if (who === 'target' && field in state.target.emotionalState) {
    ;(state.target.emotionalState as Record<string, number>)[field] = v
  } else if (who === 'relationship_ab') {
    if (field === 'affinity') state.relationshipAb.affinity = v
    else if (field === 'trust') state.relationshipAb.trust = v
    else if (field === 'familiarity') state.relationshipAb.familiarity = v
  } else if (who === 'relationship_ba') {
    if (field === 'affinity') state.relationshipBa.affinity = v
    else if (field === 'trust') state.relationshipBa.trust = v
    else if (field === 'familiarity') state.relationshipBa.familiarity = v
  }
}

export type AppliedChange = {
  who: string
  field: string
  before: number
  after: number
}

export function applyEffects(
  state: MutableConversationState,
  effects: StateEffect[],
): AppliedChange[] {
  const changes: AppliedChange[] = []
  for (const eff of effects) {
    const before = readNumeric(state, eff.who, eff.field)
    const after = before + eff.delta
    writeNumeric(state, eff.who, eff.field, after)
    changes.push({
      who: eff.who,
      field: eff.field,
      before,
      after: readNumeric(state, eff.who, eff.field),
    })
  }
  return changes
}

export function ensureRelationships(
  project: Project,
  actorId: string,
  targetId: string,
): { ab: Relationship; ba: Relationship } {
  const defaults = project.settings.relationshipDefaults
  let ab = project.relationships.find(
    (r) => r.sourceCharacterId === actorId && r.targetCharacterId === targetId,
  )
  let ba = project.relationships.find(
    (r) => r.sourceCharacterId === targetId && r.targetCharacterId === actorId,
  )
  if (!ab) {
    ab = {
      id: `rel_${actorId}_${targetId}`,
      sourceCharacterId: actorId,
      targetCharacterId: targetId,
      affinity: defaults.affinity,
      trust: defaults.trust,
      familiarity: defaults.familiarity,
      narrativeFlags: [],
    }
  }
  if (!ba) {
    ba = {
      id: `rel_${targetId}_${actorId}`,
      sourceCharacterId: targetId,
      targetCharacterId: actorId,
      affinity: defaults.affinity,
      trust: defaults.trust,
      familiarity: defaults.familiarity,
      narrativeFlags: [],
    }
  }
  return {
    ab: { ...ab, narrativeFlags: ab.narrativeFlags ?? [] },
    ba: { ...ba, narrativeFlags: ba.narrativeFlags ?? [] },
  }
}