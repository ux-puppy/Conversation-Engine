import { describe, expect, it } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { evaluateEligibility } from '../engine/conditions'
import { buildContext } from './infrastructure/buildContext'
import { rankInteractions } from './interactions/evaluator'

describe('interaction evaluator', () => {
  it('ranks enabled interactions for an actor', () => {
    const project = createStarterProject()
    const session = {
      id: 'sess',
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
    const ctx = buildContext({
      project,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
    })
    const ranked = rankInteractions(project, ctx, 0)
    expect(ranked.length).toBeGreaterThan(0)
    expect(ranked.some((r) => r.selection.status !== 'blocked')).toBe(true)
  })

  it('respects eligibility on warm greet', () => {
    const project = createStarterProject()
    const warm = project.actions.find((a) => a.id === STARTER_IDS.actionGreetWarm)!
    const session = {
      id: 'sess',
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
    const low = structuredClone(project)
    const alexLow = low.characters.find((c) => c.id === STARTER_IDS.charAlex)!
    alexLow.emotionalState.mood = 5
    const ctxLow = buildContext({
      project: low,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      currentActionId: warm.id,
    })
    expect(evaluateEligibility(warm, ctxLow).eligible).toBe(false)
  })
})