import { describe, expect, it } from 'vitest'
import { ProjectSchema } from '../../schema/entities'
import { validateProject } from '../../validation/references'
import { resolvePlayerTurnWithNpcReply } from '../../engine/playerTurnWithReply'
import { createMasterLibraryProject } from '../masterLibrary/createMasterLibraryProject'
import { MASTER_IDS } from '../masterLibrary/MASTER_IDS'
import { createMasterLiteProject } from './createMasterLiteProject'

describe('createMasterLiteProject', () => {
  const full = createMasterLibraryProject()
  const lite = createMasterLiteProject()

  it('parses and validates without errors', () => {
    expect(ProjectSchema.safeParse(lite).success).toBe(true)
    const issues = validateProject(lite).filter((i) => i.severity === 'error')
    expect(issues).toEqual([])
  })

  it('is much smaller than the full master library (~80% reduction)', () => {
    expect(lite.interests.length).toBeLessThan(full.interests.length * 0.35)
    expect(lite.actions.length).toBeLessThan(full.actions.filter((a) => a.enabled).length)
    expect(lite.actions.length).toBeLessThanOrEqual(
      Math.ceil(full.actions.filter((a) => a.enabled).length * 0.25) + 3,
    )
    expect(lite.dialogueTemplates.length).toBeLessThan(
      full.dialogueTemplates.length * 0.35,
    )
    expect(lite.narrativeFlags.length).toBeLessThan(
      full.narrativeFlags.length * 0.35,
    )
    expect(lite.rules.length).toBeLessThan(full.rules.length * 0.35)
  })

  it('keeps anchor actions and demo characters', () => {
    expect(lite.actions.some((a) => a.id === MASTER_IDS.actionGreet)).toBe(true)
    expect(lite.characters).toHaveLength(full.characters.length)
  })

  it('runs a simulation turn', () => {
    const snapshot = structuredClone(lite)
    snapshot.settings.deterministicMode = true
    const session = {
      id: 'sess_lite_smoke',
      participantIds: [MASTER_IDS.charMorgan, MASTER_IDS.charQuinn] as [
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
      npcId: MASTER_IDS.charQuinn,
      actionId: MASTER_IDS.actionGreet,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
  })
})