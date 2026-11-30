import { clampEmotionalField } from '../lib/emotionalFeelings'
import {
  clampRelationshipField,
  isRelationshipPropertyField,
  projectRelationshipProperties,
} from '../lib/relationshipProperties'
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

function clampField(
  project: Project | undefined,
  field: string,
  value: number,
): number {
  if (project && isRelationshipPropertyField(project, field)) {
    return clampRelationshipField(project, field, value)
  }
  if (field === 'affinity') {
    return Math.max(-100, Math.min(100, value))
  }
  if (field === 'trust' || field === 'familiarity') {
    return Math.max(0, Math.min(100, value))
  }
  return clampEmotionalField(field, value)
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
  if (who === 'relationship_ab' || who === 'relationship_ba') {
    const rel = who === 'relationship_ab' ? state.relationshipAb : state.relationshipBa
    const row = rel as Record<string, number>
    if (field in row && typeof row[field] === 'number') return row[field]
    return 0
  }
  return 0
}

function writeNumeric(
  state: MutableConversationState,
  who: StateEffect['who'],
  field: string,
  value: number,
  project?: Project,
): void {
  const v = clampField(project, field, value)
  if (who === 'actor' && field in state.actor.emotionalState) {
    ;(state.actor.emotionalState as Record<string, number>)[field] = v
  } else if (who === 'target' && field in state.target.emotionalState) {
    ;(state.target.emotionalState as Record<string, number>)[field] = v
  } else if (who === 'relationship_ab' || who === 'relationship_ba') {
    const rel = who === 'relationship_ab' ? state.relationshipAb : state.relationshipBa
    const row = rel as Record<string, number>
    if (field in row || isRelationshipPropertyField(project, field)) {
      row[field] = v
    }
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
  project?: Project,
): AppliedChange[] {
  const changes: AppliedChange[] = []
  for (const eff of effects) {
    const before = readNumeric(state, eff.who, eff.field)
    const after = before + eff.delta
    writeNumeric(state, eff.who, eff.field, after, project)
    changes.push({
      who: eff.who,
      field: eff.field,
      before,
      after: readNumeric(state, eff.who, eff.field),
    })
  }
  return changes
}

function newRelationshipPair(
  project: Project,
  actorId: string,
  targetId: string,
): { ab: Relationship; ba: Relationship } {
  const defaults = project.settings.relationshipDefaults
  const make = (sourceId: string, destId: string): Relationship => {
    const base: Record<string, unknown> = {
      id: `rel_${sourceId}_${destId}`,
      sourceCharacterId: sourceId,
      targetCharacterId: destId,
      narrativeFlags: [] as string[],
    }
    for (const p of projectRelationshipProperties(project)) {
      base[p.id] = defaults[p.id] ?? p.defaultValue
    }
    return base as Relationship
  }
  return { ab: make(actorId, targetId), ba: make(targetId, actorId) }
}

export function ensureRelationships(
  project: Project,
  actorId: string,
  targetId: string,
): { ab: Relationship; ba: Relationship } {
  let ab = project.relationships.find(
    (r) => r.sourceCharacterId === actorId && r.targetCharacterId === targetId,
  )
  let ba = project.relationships.find(
    (r) => r.sourceCharacterId === targetId && r.targetCharacterId === actorId,
  )
  if (!ab || !ba) {
    const pair = newRelationshipPair(project, actorId, targetId)
    if (!ab) ab = pair.ab
    if (!ba) ba = pair.ba
  }
  return {
    ab: { ...ab, narrativeFlags: ab.narrativeFlags ?? [] },
    ba: { ...ba, narrativeFlags: ba.narrativeFlags ?? [] },
  }
}