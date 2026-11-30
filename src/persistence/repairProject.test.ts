import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION } from '../schema/entities'
import { createStarterProject, STARTER_IDS } from './starterProject'
import { repairLegacyProject } from './repairProject'

describe('repairLegacyProject', () => {
  it('hard-breaks legacy schema to starter template', () => {
    const custom = createStarterProject()
    custom.origin = 'custom'
    custom.schemaVersion = 10
    custom.actions = custom.actions.filter(
      (a) => a.id !== STARTER_IDS.actionTalkInstruments,
    )
    const repaired = repairLegacyProject(custom)
    expect(repaired.schemaVersion).toBe(SCHEMA_VERSION)
    expect(
      repaired.actions.some((a) => a.id === STARTER_IDS.actionTalkInstruments),
    ).toBe(true)
    expect(repaired.id).toBe(custom.id)
    expect(repaired.name).toBe(custom.name)
  })

  it('keeps v17 starter projects and syncs libraries', () => {
    const starter = createStarterProject()
    const repaired = repairLegacyProject(starter)
    expect(repaired.origin).toBe('starter')
    expect(repaired.schemaVersion).toBe(SCHEMA_VERSION)
    expect(repaired.relationshipProperties.length).toBeGreaterThan(0)
  })
})