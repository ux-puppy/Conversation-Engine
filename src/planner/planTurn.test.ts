import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { createLibraryV3Project } from '../persistence/libraryV3/createLibraryV3Project'
import { V3_IDS } from '../persistence/libraryV3/ids'
import { ACT_IDS } from '../persistence/buildStarterV18'
import type { ConversationTurn, Project } from '../schema/entities'
import { buildContext } from '../simulation/infrastructure/buildContext'
import { planTurn } from './planTurn'
import { defaultSessionNarrative } from '../engine/narrative'

describe('planTurn', () => {
  it('prefers greet on opening', () => {
    const project = createStarterProject()
    const session = {
      id: 's1',
      participantIds: ['', ''] as [string, string],
      initiatorId: project.characters[0]!.id,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: defaultSessionNarrative(),
    }
    const alex = project.characters[0]!.id
    const sam = project.characters[1]!.id
    session.participantIds = [alex, sam]
    session.initiatorId = alex
    const ctx = buildContext({
      project,
      session,
      actorId: alex,
      targetId: sam,
    })
    const plan = planTurn(project, session, ctx, 0)
    expect(plan.intent === 'greet' || plan.dialogueActId === ACT_IDS.greet).toBe(
      true,
    )
  })

  it('prefers respond over agree after opponent check-in', () => {
    const base = createLibraryV3Project()
    const sessionId = 's_check_in'
    const priya = V3_IDS.charPriya
    const casey = V3_IDS.charCasey
    const checkInTurn: ConversationTurn = {
      id: 't_check_in',
      sessionId,
      actorId: priya,
      targetId: casey,
      dialogueActId: V3_IDS.actCheckIn,
      interpretedIntent: 'check_in',
      score: 40,
      outcomeTier: 'neutral',
      renderedDialogue: 'Rough day or just tired?',
      scoreBreakdown: [],
      stateChanges: [],
      timestamp: '2020-01-01T00:00:00.000Z',
    }
    const session = {
      id: sessionId,
      participantIds: [priya, casey] as [string, string],
      initiatorId: priya,
      startedAt: new Date().toISOString(),
      turnIds: [checkInTurn.id],
      status: 'active' as const,
      narrative: defaultSessionNarrative(),
    }
    const project: Project = {
      ...base,
      sessions: [...base.sessions, session],
      turns: [...base.turns, checkInTurn],
    }
    const ctx = buildContext({
      project,
      session,
      actorId: casey,
      targetId: priya,
    })
    const plan = planTurn(project, session, ctx, 1)
    expect(plan.dialogueActId).toBe(V3_IDS.actRespond)
    expect(plan.intent).toBe('respond')
    const agreeRank = plan.rankedActIds.find(
      (r) => r.dialogueActId === V3_IDS.actAgree,
    )
    const respondRank = plan.rankedActIds.find(
      (r) => r.dialogueActId === V3_IDS.actRespond,
    )
    expect(respondRank!.score).toBeGreaterThan(agreeRank!.score)
  })
})