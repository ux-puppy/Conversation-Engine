import { describe, expect, it } from 'vitest'
import { defaultSessionNarrative } from '../engine/narrative'
import { buildContext as buildEvalContext } from '../simulation/infrastructure/buildContext'
import { evaluateCondition } from '../engine/conditions'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import {
  defaultEmotionalState,
  formatFeelingStrip,
  normalizeEmotionalState,
} from './emotionalFeelings'

describe('emotional feelings', () => {
  it('normalizes legacy partial state', () => {
    const s = normalizeEmotionalState({ mood: 5, energy: 70 })
    expect(s.happiness).toBe(0)
    expect(s.flirtiness).toBe(0)
    expect(s).toEqual({
      ...defaultEmotionalState(),
      mood: 5,
      energy: 70,
    })
  })

  it('formats dominant feelings', () => {
    const s = defaultEmotionalState()
    s.flirtiness = 40
    s.anger = -30
    expect(formatFeelingStrip(s)).toContain('flirty')
  })

  it('evaluates happiness conditions', () => {
    const project = createStarterProject()
    const jordan = project.characters.find(
      (c) => c.id === STARTER_IDS.charJordan,
    )!
    jordan.emotionalState.happiness = -30
    const ctx = buildEvalContext({
      project,
      session: {
        id: 's',
        participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan],
        initiatorId: STARTER_IDS.charAlex,
        startedAt: new Date().toISOString(),
        turnIds: [],
        status: 'active',
        narrative: defaultSessionNarrative(),
      },
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
    })
    const leaf = {
      type: 'leaf' as const,
      who: 'target' as const,
      subject: 'happiness' as const,
      comparator: 'lt' as const,
      value: 0,
    }
    expect(evaluateCondition(leaf, ctx)).toBe(true)
  })
})