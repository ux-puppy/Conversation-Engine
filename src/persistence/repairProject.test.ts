import { describe, expect, it } from 'vitest'
import { createStarterProject } from './starterProject'
import { repairLegacyProject } from './repairProject'
import { STARTER_IDS } from './starterProject'

describe('repairLegacyProject', () => {
  it('does not re-inject deleted starter actions on custom projects', () => {
    const custom = createStarterProject()
    custom.origin = 'custom'
    custom.name = 'My game'
    custom.id = 'project_custom'
    custom.schemaVersion = 3
    custom.actions = custom.actions.filter(
      (a) => a.id !== STARTER_IDS.actionTalkInstruments,
    )
    const repaired = repairLegacyProject(custom)
    expect(
      repaired.actions.some((a) => a.id === STARTER_IDS.actionTalkInstruments),
    ).toBe(false)
    expect(repaired.origin).toBe('custom')
  })

  it('marks starter-origin projects', () => {
    const starter = createStarterProject()
    starter.schemaVersion = 3
    starter.origin = undefined as unknown as 'starter'
    const repaired = repairLegacyProject(starter)
    expect(repaired.origin).toBe('starter')
    expect(repaired.schemaVersion).toBe(4)
  })
})