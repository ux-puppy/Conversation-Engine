import { describe, expect, it } from 'vitest'
import type { ConversationSession } from '../schema/entities'
import { ACT_IDS } from '../persistence/buildStarterV18'
import { createStarterProject } from '../persistence/starterProject'
import { createSimulationRuntime } from '../simulation'
import { defaultSessionNarrative } from '../engine/narrative'

describe('pasta joke cluster', () => {
  it('includes brief example lines in starter library', () => {
    const project = createStarterProject()
    expect(project.dialogueLines.length).toBeGreaterThanOrEqual(200)
    const pasta = project.dialogueLines.find((l) =>
      l.text.includes('burn the water'),
    )
    const reply = project.dialogueLines.find((l) =>
      l.text.includes('physically possible'),
    )
    expect(pasta).toBeTruthy()
    expect(reply?.respondsToIntent).toBe('joke')
  })

  it('can run multi-turn planner exchange', () => {
    const project = createStarterProject()
    const alex = project.characters.find((c) => c.name === 'Alex')!
    const sam = project.characters.find((c) => c.name === 'Sam')!
    const session = {
      id: 'pasta_sess',
      participantIds: [alex.id, sam.id] as [string, string],
      initiatorId: alex.id,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: defaultSessionNarrative(),
    }
    project.sessions.push(session)
    project.settings.deterministicMode = true
    const rt = createSimulationRuntime(structuredClone(project))
    let live: ConversationSession = session
    let idx = 0
    let speaker = alex.id
    const turnRecords: { rendered: string; planner?: { candidateLineIds: string[]; intent: string } }[] = []
    const forcedActs = [ACT_IDS.joke, ACT_IDS.respond]
    const pastaJoke = project.dialogueLines.find((l) =>
      l.text.includes('burn the water'),
    )!
    const pastaReply = project.dialogueLines.find((l) =>
      l.text.includes('physically possible'),
    )!
    for (let i = 0; i < forcedActs.length; i++) {
      const target = speaker === alex.id ? sam.id : alex.id
      const r = rt.stepConversation({
        session: live,
        actorId: speaker,
        targetId: target,
        turnIndex: idx,
        planOptions: { forceDialogueActId: forcedActs[i] },
      })
      expect(r.ok).toBe(true)
      if (!r.ok) return
      live = r.session
      idx += r.turns.length
      const turn = r.turns[0]!
      turnRecords.push({
        rendered: turn.renderedDialogue,
        planner: turn.planner,
      })
      speaker = target
    }
    expect(turnRecords[0]!.planner?.intent).toBe('joke')
    expect(turnRecords[0]!.planner?.candidateLineIds).toContain(pastaJoke.id)
    expect(turnRecords[1]!.planner?.intent).toBe('respond')
    expect(turnRecords[1]!.planner?.candidateLineIds).toContain(pastaReply.id)
    expect(turnRecords[0]!.rendered.length).toBeGreaterThan(0)
    expect(turnRecords[1]!.rendered.length).toBeGreaterThan(0)
  })
})