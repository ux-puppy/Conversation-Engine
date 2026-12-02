import { describe, expect, it } from 'vitest'
import { defaultEmotionalState } from './emotionalFeelings'
import {
  buildSessionEmotionalTimeline,
  emotionalChangesFromTurn,
} from './emotionalStateTimeline'
import type { Character, ConversationTurn } from '../schema/entities'

function char(id: string, mood: number): Character {
  return {
    id,
    name: id,
    description: '',
    traitAssignments: [],
    interestValues: [],
    socialPreferenceValues: [],
    skillLevels: [],
    sexualPreferenceIds: [],
    emotionalState: { ...defaultEmotionalState(), mood },
    status: 'active',
  }
}

describe('emotionalStateTimeline', () => {
  it('replays mood backward to session start', () => {
    const player = char('p', 10)
    const npc = char('n', -2)
    const turn: ConversationTurn = {
      id: 't1',
      sessionId: 's',
      actorId: 'p',
      targetId: 'n',
      dialogueActId: 'a',
      score: 50,
      outcomeTier: 'neutral',
      renderedDialogue: 'hi',
      scoreBreakdown: [],
      stateChanges: [
        { who: 'target', field: 'mood', before: 0, after: -2 },
        { who: 'actor', field: 'mood', before: 12, after: 10 },
      ],
      timestamp: new Date().toISOString(),
    }
    const timeline = buildSessionEmotionalTimeline(player, npc, [turn])
    expect(timeline).toHaveLength(2)
    expect(timeline[0]!.player.mood).toBe(12)
    expect(timeline[0]!.npc.mood).toBe(0)
    expect(timeline[1]!.player.mood).toBe(10)
    expect(timeline[1]!.npc.mood).toBe(-2)
  })

  it('extracts emotional changes from a turn', () => {
    const player = char('p', 0)
    const npc = char('n', 0)
    const turn: ConversationTurn = {
      id: 't1',
      sessionId: 's',
      actorId: 'p',
      targetId: 'n',
      dialogueActId: 'a',
      score: 50,
      outcomeTier: 'neutral',
      renderedDialogue: 'hi',
      scoreBreakdown: [],
      stateChanges: [
        { who: 'target', field: 'happiness', before: 0, after: 3 },
        { who: 'relationship_ab', field: 'trust', before: 20, after: 22 },
      ],
      timestamp: new Date().toISOString(),
    }
    const changes = emotionalChangesFromTurn(turn, {
      characters: [player, npc],
    })
    expect(changes).toHaveLength(1)
    expect(changes[0]!.delta).toBe(3)
  })
})