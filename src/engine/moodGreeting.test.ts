import { describe, expect, it } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { buildContext } from '../simulation/infrastructure/buildContext'
import { evaluateEligibility } from './conditions'
import { createSimulationRuntime } from '../simulation'

function activeSession(
  id: string,
  a: string,
  b: string,
) {
  return {
    id,
    participantIds: [a, b] as [string, string],
    initiatorId: a,
    startedAt: new Date().toISOString(),
    turnIds: [] as string[],
    status: 'active' as const,
    narrative: { flags: [] as string[] },
  }
}

describe('mood-gated greet variants', () => {
  it('warm greet requires actor mood at or above threshold', () => {
    const project = createStarterProject()
    const warm = project.actions.find((a) => a.id === STARTER_IDS.actionGreetWarm)!
    const flat = project.actions.find((a) => a.id === STARTER_IDS.actionGreetFlat)!
    const session = activeSession(
      'mood_gate',
      STARTER_IDS.charAlex,
      STARTER_IDS.charJordan,
    )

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
    expect(evaluateEligibility(flat, ctxLow).eligible).toBe(true)

    const high = structuredClone(project)
    const alexHigh = high.characters.find((c) => c.id === STARTER_IDS.charAlex)!
    alexHigh.emotionalState.mood = 20
    const ctxHigh = buildContext({
      project: high,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      currentActionId: warm.id,
    })
    expect(evaluateEligibility(warm, ctxHigh).eligible).toBe(true)
  })

  it('flat greet lowers target mood', () => {
    const project = createStarterProject()
    project.settings.deterministicMode = true
    const session = activeSession(
      'flat_mood',
      STARTER_IDS.charAlex,
      STARTER_IDS.charJordan,
    )
    const alex = project.characters.find((c) => c.id === STARTER_IDS.charAlex)!
    alex.emotionalState.mood = 0

    const result = createSimulationRuntime(project).performInteractionWithNpcReply({
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreetFlat,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const jordan = result.project.characters.find(
      (c) => c.id === STARTER_IDS.charJordan,
    )!
    expect(jordan.emotionalState.mood).toBeLessThan(0)
  })
})