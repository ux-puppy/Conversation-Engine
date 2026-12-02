import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { createSimulationRuntime } from '../simulation'
import { scoreToTier, clampScore } from './tiers'
import { defaultSessionNarrative } from './narrative'

describe('tiers', () => {
  it('clamps score to 0-100', () => {
    expect(clampScore(-5)).toBe(0)
    expect(clampScore(150)).toBe(100)
  })

  it('maps tiers from settings', () => {
    const p = createStarterProject()
    expect(scoreToTier(20, p)).toBe('negative')
    expect(scoreToTier(50, p)).toBe('neutral')
    expect(scoreToTier(70, p)).toBe('positive')
    expect(scoreToTier(90, p)).toBe('very_positive')
  })
})

describe('processTurn', () => {
  const base = createStarterProject()
  base.settings.deterministicMode = true

  it('runs a planned turn', () => {
    const session = {
      id: 'test_sess',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charSam] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: defaultSessionNarrative(),
    }

    const r = createSimulationRuntime(structuredClone(base)).stepConversation({
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charSam,
      turnIndex: 0,
    })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.turns[0]!.renderedDialogue.length).toBeGreaterThan(0)
    }
  })
})