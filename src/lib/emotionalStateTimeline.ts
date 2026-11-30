import {
  BIPOLAR_FEELING_KEYS,
  FEELING_FIELD_LABELS,
  VITAL_FIELD_KEYS,
  VITAL_FIELD_LABELS,
  isProjectEmotionalField,
} from './emotionalFeelings'
import type { Project } from '../schema/entities'
import type {
  Character,
  ConversationTurn,
  EmotionalState,
} from '../schema/entities'

export const EMOTIONAL_STATE_FIELDS = [
  ...BIPOLAR_FEELING_KEYS,
  ...VITAL_FIELD_KEYS,
] as const

export type EmotionalStateField = (typeof EMOTIONAL_STATE_FIELDS)[number]

export function emotionalFieldLabel(field: string): string {
  if (field in FEELING_FIELD_LABELS) {
    return FEELING_FIELD_LABELS[field as keyof typeof FEELING_FIELD_LABELS]
  }
  if (field in VITAL_FIELD_LABELS) {
    return VITAL_FIELD_LABELS[field as keyof typeof VITAL_FIELD_LABELS]
  }
  return field
}

export function isEmotionalStateField(
  field: string,
  project?: Project | null,
): field is EmotionalStateField {
  if (isProjectEmotionalField(project, field)) return true
  return (EMOTIONAL_STATE_FIELDS as readonly string[]).includes(field)
}

export type EmotionalTurnChange = {
  participantId: string
  participantName: string
  field: EmotionalStateField
  fieldLabel: string
  before: number
  after: number
  delta: number
}

export function emotionalChangesFromTurn(
  turn: ConversationTurn,
  project: { characters: Character[] },
): EmotionalTurnChange[] {
  const name = (id: string) =>
    project.characters.find((c) => c.id === id)?.name ?? id
  const out: EmotionalTurnChange[] = []
  for (const c of turn.stateChanges) {
    if (!isEmotionalStateField(c.field, project as Project | null)) continue
    let participantId: string | null = null
    if (c.who === 'actor') participantId = turn.actorId
    else if (c.who === 'target') participantId = turn.targetId
    else continue
    out.push({
      participantId,
      participantName: name(participantId),
      field: c.field,
      fieldLabel: emotionalFieldLabel(c.field),
      before: c.before,
      after: c.after,
      delta: c.after - c.before,
    })
  }
  return out
}

export type PairEmotionalSnapshot = {
  turnId: string | null
  turnIndex: number
  player: EmotionalState
  npc: EmotionalState
}

/** Reconstruct player/npc emotional state after each turn (and before the session). */
export function buildSessionEmotionalTimeline(
  player: Character,
  npc: Character,
  turns: ConversationTurn[],
): PairEmotionalSnapshot[] {
  const p: EmotionalState = { ...player.emotionalState }
  const n: EmotionalState = { ...npc.emotionalState }
  const snapshots: PairEmotionalSnapshot[] = []

  for (let i = turns.length - 1; i >= 0; i--) {
    const turn = turns[i]!
    snapshots.unshift({
      turnId: turn.id,
      turnIndex: i,
      player: { ...p },
      npc: { ...n },
    })
    for (const change of [...turn.stateChanges].reverse()) {
      if (!isEmotionalStateField(change.field)) continue
      let participantId: string | null = null
      if (change.who === 'actor') participantId = turn.actorId
      else if (change.who === 'target') participantId = turn.targetId
      else continue
      const before = change.before
      if (participantId === player.id) {
        ;(p as Record<string, number>)[change.field] = before
      } else if (participantId === npc.id) {
        ;(n as Record<string, number>)[change.field] = before
      }
    }
  }

  snapshots.unshift({
    turnId: null,
    turnIndex: -1,
    player: { ...p },
    npc: { ...n },
  })
  return snapshots
}

export function snapshotAfterTurn(
  timeline: PairEmotionalSnapshot[],
  turnId: string | null,
): PairEmotionalSnapshot | undefined {
  if (!turnId) {
    return timeline[timeline.length - 1]
  }
  return timeline.find((s) => s.turnId === turnId)
}