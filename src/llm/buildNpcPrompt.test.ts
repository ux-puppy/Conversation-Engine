import { describe, expect, it } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { resolvePlayerTurnWithNpcReply } from '../engine/playerTurnWithReply'
import { newId } from '../schema/ids'
import type { ConversationSession, ConversationTurn } from '../schema/entities'
import { buildNpcPrompt, formatNpcPromptForCopy } from './buildNpcPrompt'

function sessionFor(project: ReturnType<typeof createStarterProject>) {
  const session: ConversationSession = {
    id: 'sess_prompt',
    participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan],
    initiatorId: STARTER_IDS.charAlex,
    startedAt: new Date().toISOString(),
    turnIds: [],
    status: 'active',
    narrative: { flags: [] },
  }
  project.sessions.push(session)
  return session
}

function makeTurn(
  partial: Partial<ConversationTurn> & Pick<ConversationTurn, 'actorId' | 'renderedDialogue'>,
): ConversationTurn {
  const ts = partial.timestamp ?? new Date().toISOString()
  return {
    id: newId('turn'),
    sessionId: 'sess_prompt',
    targetId: STARTER_IDS.charJordan,
    actionId: STARTER_IDS.actionGreet,
    score: 50,
    outcomeTier: 'neutral',
    scoreBreakdown: [],
    matchedRuleIds: [],
    stateChanges: [],
    timestamp: ts,
    ...partial,
  }
}

describe('buildNpcPrompt', () => {
  it('includes NPC, tier tone, chosen action and trimmed history', () => {
    const project = createStarterProject()
    project.settings.llm.historyTurns = 2
    const session = sessionFor(project)

    const jordan = project.characters.find((c) => c.id === STARTER_IDS.charJordan)!
    const oldTs = new Date(Date.now() - 60_000).toISOString()
    const midTs = new Date(Date.now() - 30_000).toISOString()
    const nowTs = new Date().toISOString()

    project.turns.push(
      makeTurn({
        id: 't1',
        actorId: STARTER_IDS.charAlex,
        targetId: STARTER_IDS.charJordan,
        renderedDialogue: 'Old line one',
        timestamp: oldTs,
      }),
      makeTurn({
        id: 't2',
        actorId: STARTER_IDS.charJordan,
        targetId: STARTER_IDS.charAlex,
        renderedDialogue: 'Old line two',
        timestamp: midTs,
      }),
      makeTurn({
        id: 't3',
        actorId: STARTER_IDS.charAlex,
        targetId: STARTER_IDS.charJordan,
        renderedDialogue: 'Recent player line',
        timestamp: nowTs,
        actionId: STARTER_IDS.actionJoke,
      }),
    )

    const result = resolvePlayerTurnWithNpcReply({
      project,
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionCompliment,
      turnIndexStart: project.turns.length,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const playerTurn = result.turns[0]!
    const npcTurn = result.turns[1]!
    project.turns.push(...result.turns)

    const npcAction = project.actions.find((a) => a.id === npcTurn.actionId)
    const { systemInstruction, contents } = buildNpcPrompt(
      project,
      session,
      { ...npcTurn, templateDialogue: npcTurn.renderedDialogue },
      playerTurn,
    )

    expect(systemInstruction).toContain(jordan.name)
    expect(systemInstruction).toContain('Traits:')
    expect(contents[0]!.parts[0]!.text).toContain(npcAction?.name ?? '')
    expect(contents[0]!.parts[0]!.text).toContain(npcTurn.outcomeTier)
    expect(contents[0]!.parts[0]!.text).not.toContain('Old line one')
    expect(contents[0]!.parts[0]!.text).toContain('Recent player line')

    const copied = formatNpcPromptForCopy({ systemInstruction, contents })
    expect(copied).toContain('=== System ===')
    expect(copied).toContain('=== User ===')
    expect(copied).toContain(jordan.name)
  })
})