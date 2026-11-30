import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { createSimulationRuntime } from '../simulation'
import { scoreToTier, clampScore } from './tiers'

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

  it('resolves a joke with different scores when target humour pref changes', () => {
    const session = {
      id: 'test_sess',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }

    const low = structuredClone(base)
    const high = structuredClone(base)
    const j = high.characters.find((c) => c.id === STARTER_IDS.charJordan)!
    const pref = j.socialPreferenceValues.find(
      (p) => p.preferenceId === STARTER_IDS.prefHumour,
    )
    if (pref) pref.value = 3
    const jLow = low.characters.find((c) => c.id === STARTER_IDS.charJordan)!
    const prefLow = jLow.socialPreferenceValues.find(
      (p) => p.preferenceId === STARTER_IDS.prefHumour,
    )
    if (prefLow) prefLow.value = -3

    const rLow = createSimulationRuntime(low).performInteraction({
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionJoke,
      turnIndex: 0,
    })
    const rHigh = createSimulationRuntime(high).performInteraction({
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionJoke,
      turnIndex: 0,
    })
    expect(rLow.ok && rHigh.ok).toBe(true)
    if (rLow.ok && rHigh.ok) {
      expect(rHigh.turn.score).toBeGreaterThan(rLow.turn.score)
    }
  })
})