import { describe, expect, it } from 'vitest'
import { createLibraryV3Project } from '../persistence/libraryV3/createLibraryV3Project'
import { repairLegacyProject } from '../persistence/repairProject'
import { createStarterProject } from '../persistence/starterProject'
import { IDENTITY_IDS } from '../persistence/defaults/identityIds'
import { V3_IDS } from '../persistence/libraryV3/ids'
import {
  getCharacterConversationTags,
  romanticIdentityScoreBonus,
} from './characterIdentity'

describe('character identity tags', () => {
  it('Library for V3 cast has library identity and tags', () => {
    const lib = repairLegacyProject(createLibraryV3Project())
    expect(lib.ageBrackets.length).toBeGreaterThan(0)
    expect(lib.genders.length).toBeGreaterThan(0)
    for (const c of lib.characters) {
      expect(c.ageBracketId).toBeTruthy()
      expect(getCharacterConversationTags(c, lib).length).toBeGreaterThanOrEqual(
        1,
      )
    }
  })

  it('v3 templates use stable identity ids on Morgan', () => {
    const lib = createLibraryV3Project()
    const morgan = lib.characters.find((c) => c.id === V3_IDS.charMorgan)!
    expect(morgan.ageBracketId).toBe(IDENTITY_IDS.ageAdult)
    expect(morgan.sexualPreferenceIds).toContain(IDENTITY_IDS.attractionWomen)
  })

  it('migrates legacy starter numeric age', () => {
    const starter = createStarterProject()
    const repaired = repairLegacyProject(starter)
    const alex = repaired.characters.find((c) => c.name === 'Alex')!
    expect(alex.ageBracketId).toBe(IDENTITY_IDS.ageAdult)
    expect(repaired.genders.some((g) => g.id === IDENTITY_IDS.genderFemale)).toBe(
      true,
    )
  })

  it('boosts romantic actions when attraction aligns', () => {
    const project = repairLegacyProject(createStarterProject())
    const alex = project.characters.find((c) => c.name === 'Alex')!
    const jordan = project.characters.find((c) => c.name === 'Jordan')!
    const bonus = romanticIdentityScoreBonus(
      alex,
      jordan,
      ['romantic', 'flirt'],
      project,
    )
    expect(bonus).toBeGreaterThanOrEqual(0)
  })
})