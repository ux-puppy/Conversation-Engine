import { describe, expect, it } from 'vitest'
import { createLibraryV3Project } from '../persistence/libraryV3/createLibraryV3Project'
import { V3_IDS } from '../persistence/libraryV3/ids'
import type { ConversationTurn, Project } from '../schema/entities'
import { buildContext } from '../simulation/infrastructure/buildContext'
import { planTurn } from '../planner/planTurn'
import { retrieveDialogueLine } from './retrieve'
import { defaultSessionNarrative } from '../engine/narrative'

describe('retrieveDialogueLine after check-in', () => {
  it('picks a check-in response line, not generic agree copy', () => {
    const base = createLibraryV3Project()
    const sessionId = 's_check_in_retrieve'
    const priya = V3_IDS.charPriya
    const casey = V3_IDS.charCasey
    const checkInTurn: ConversationTurn = {
      id: 't_check_in_r',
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
    const retrieved = retrieveDialogueLine(
      project,
      ctx,
      plan,
      'neutral',
      [],
      () => 0,
      'mixed',
    )
    expect(retrieved).toBeDefined()
    expect(retrieved!.line.respondsToIntent).toBe('check_in')
    expect(retrieved!.line.text).not.toMatch(/Fair point/i)
  })
})