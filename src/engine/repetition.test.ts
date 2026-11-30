import { describe, expect, it } from 'vitest'
import type { Project } from '../schema/entities'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { buildContext } from '../simulation/infrastructure/buildContext'
import { evaluateEligibility } from './conditions'
import { actorTurnsSinceLastUse } from './repetition'

describe('repetition blocking', () => {
  it('blocks reusing the same action in one session by default', () => {
    const project = createStarterProject()
    const alex = STARTER_IDS.charAlex
    const jordan = STARTER_IDS.charJordan
    const sessionId = 'sess_rep'
    const session = {
      id: sessionId,
      participantIds: [alex, jordan] as [string, string],
      initiatorId: alex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
    const actionId = STARTER_IDS.actionCompliment
    const turns = [
      {
        id: 't1',
        sessionId,
        actorId: alex,
        targetId: jordan,
        actionId,
        timestamp: '2020-01-01T00:00:00.000Z',
      },
    ]
    const full: Project = {
      ...project,
      sessions: [session],
      turns: turns as Project['turns'],
    }
    const action = full.actions.find((a) => a.id === actionId)!
    const ctx = buildContext({
      project: full,
      session,
      actorId: alex,
      targetId: jordan,
      currentActionId: actionId,
    })
    const elig = evaluateEligibility(action, ctx)
    expect(elig.eligible).toBe(false)
    if (elig.eligible) return
    expect(elig.reasons.some((r) => r.includes('already used'))).toBe(true)
  })

  it('counts actor turns since last use', () => {
    const alex = 'a'
    const turns = [
      { actorId: alex, actionId: 'x' },
      { actorId: 'b', actionId: 'y' },
      { actorId: alex, actionId: 'z' },
    ] as { actorId: string; actionId: string }[]
    expect(actorTurnsSinceLastUse(turns as never, alex, 'x')).toBe(1)
    expect(actorTurnsSinceLastUse(turns as never, alex, 'z')).toBe(0)
  })
})