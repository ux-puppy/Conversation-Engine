import { describe, expect, it } from 'vitest'
import { ProjectSchema } from '../../schema/entities'
import { validateProject } from '../../validation/references'
import { createMasterLibraryProject } from './createMasterLibraryProject'
import { MASTER_IDS } from './MASTER_IDS'
import { resolvePlayerTurnWithNpcReply } from '../../engine/playerTurnWithReply'
import { runBatch } from '../../engine/batch'

describe('createMasterLibraryProject', () => {
  const project = createMasterLibraryProject()

  it('parses and validates without errors', () => {
    expect(ProjectSchema.safeParse(project).success).toBe(true)
    const issues = validateProject(project)
    const errors = issues.filter((i) => i.severity === 'error')
    expect(errors).toEqual([])
  })

  it('meets catalog scale floors', () => {
    expect(project.interests.length).toBeGreaterThanOrEqual(400)
    expect(project.actions.length).toBeGreaterThanOrEqual(150)
    expect(project.narrativeFlags.length).toBeGreaterThanOrEqual(150)
    expect(project.dialogueTemplates.length).toBeGreaterThanOrEqual(500)
  })

  it('keeps simulation playable with a small enabled action set', () => {
    const enabled = project.actions.filter((a) => a.enabled)
    expect(enabled.length).toBeGreaterThan(10)
    expect(enabled.length).toBeLessThan(50)
    expect(enabled.some((a) => a.id === MASTER_IDS.actionGreet)).toBe(true)
  })

  it('runs a simulation turn', () => {
    const snapshot = structuredClone(project)
    snapshot.settings.deterministicMode = true
    const session = {
      id: 'sess_master_smoke',
      participantIds: [MASTER_IDS.charMorgan, MASTER_IDS.charRiley] as [
        string,
        string,
      ],
      initiatorId: MASTER_IDS.charMorgan,
      startedAt: new Date().toISOString(),
      status: 'active' as const,
      turnIds: [],
      narrative: { flags: [] },
    }
    const result = resolvePlayerTurnWithNpcReply({
      project: snapshot,
      session,
      playerId: MASTER_IDS.charMorgan,
      npcId: MASTER_IDS.charRiley,
      actionId: MASTER_IDS.actionGreet,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.turns[0]!.renderedDialogue.length).toBeGreaterThan(0)
      expect(result.turns.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('runs batch without throwing', () => {
    const snapshot = structuredClone(project)
    snapshot.settings.deterministicMode = true
    const batch = runBatch({
      project: snapshot,
      playerId: MASTER_IDS.charMorgan,
      npcId: MASTER_IDS.charRiley,
      runs: 3,
      maxTurns: 4,
      policy: 'random',
    })
    expect(batch.avgTurns).toBeGreaterThan(0)
  })
})