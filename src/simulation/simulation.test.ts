import { describe, expect, it } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { buildContext } from './infrastructure/buildContext'
import { rankInteractions } from './interactions/evaluator'
import { defaultSessionNarrative } from '../engine/narrative'

describe('dialogue act evaluator', () => {
  it('ranks enabled acts for an actor', () => {
    const project = createStarterProject()
    const session = {
      id: 'sess',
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
    const ctx = buildContext({
      project,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charSam,
    })
    const ranked = rankInteractions(project, ctx, 0)
    expect(ranked.length).toBeGreaterThan(0)
    expect(ranked.some((r) => r.selection.status !== 'blocked')).toBe(true)
  })
})