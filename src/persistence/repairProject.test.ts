import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION } from '../schema/entities'
import { ACT_IDS } from './buildStarterV18'
import { createStarterProject } from './starterProject'
import { repairLegacyProject } from './repairProject'

describe('repairLegacyProject', () => {
  it('hard-breaks legacy schema to starter template', () => {
    const custom = createStarterProject()
    custom.origin = 'custom'
    custom.schemaVersion = 10
    custom.dialogueActs = custom.dialogueActs.filter(
      (a) => a.id !== ACT_IDS.joke,
    )
    const repaired = repairLegacyProject(custom)
    expect(repaired.schemaVersion).toBe(SCHEMA_VERSION)
    expect(repaired.dialogueActs.some((a) => a.id === ACT_IDS.joke)).toBe(true)
    expect(repaired.id).toBe(custom.id)
    expect(repaired.name).toBe(custom.name)
  })

  it('keeps current starter projects and syncs libraries', () => {
    const starter = createStarterProject()
    const repaired = repairLegacyProject(starter)
    expect(repaired.origin).toBe('starter')
    expect(repaired.schemaVersion).toBe(SCHEMA_VERSION)
    expect(repaired.relationshipProperties.length).toBeGreaterThan(0)
  })
})