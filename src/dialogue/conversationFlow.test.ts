import { describe, expect, it } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { createSimulationRuntime } from '../simulation'
import { inferDialoguePick } from './conversationFlow'

describe('conversation reply flow', () => {
  it('uses respond dialogue after the other party spoke', () => {
    let project = createStarterProject()
    const alex = STARTER_IDS.charAlex
    const jordan = STARTER_IDS.charJordan
    const session = {
      id: 'sess_flow',
      participantIds: [alex, jordan] as [string, string],
      initiatorId: alex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
    project = {
      ...project,
      sessions: [session],
      turns: [],
    }
    const rt = createSimulationRuntime(structuredClone(project))
    const started = rt.startConversation(alex, jordan, alex)
    const r1 = rt.performInteractionWithNpcReply({
      session: started,
      playerId: alex,
      npcId: jordan,
      actionId: STARTER_IDS.actionCompliment,
      turnIndexStart: 0,
    })
    expect(r1.ok).toBe(true)
    if (!r1.ok) return
    expect(r1.turns.length).toBeGreaterThanOrEqual(2)
    const npcTurn = r1.turns[1]!
    expect(npcTurn.actorId).toBe(jordan)
    expect(npcTurn.renderedDialogue).not.toBe('…')
    const pick = inferDialoguePick(
      r1.project,
      r1.session,
      jordan,
    )
    expect(pick.lineRole).toBe('respond')
    expect(pick.respondToActionId).toBe(STARTER_IDS.actionCompliment)
  })
})