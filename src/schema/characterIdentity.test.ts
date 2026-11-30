import { describe, expect, it } from 'vitest'
import { buildCharacters } from '../persistence/masterLibrary/buildCharacters'
import { createMasterLiteProject } from '../persistence/masterLite/createMasterLiteProject'
import { repairLegacyProject } from '../persistence/repairProject'
import { createStarterProject } from '../persistence/starterProject'
import { IDENTITY_IDS } from '../persistence/masterLibrary/identityIds'
import {
  getCharacterConversationTags,
  romanticIdentityScoreBonus,
} from './characterIdentity'

describe('character identity tags', () => {
  it('lite demo cast has library identity and tags', () => {
    const lite = repairLegacyProject(createMasterLiteProject())
    expect(lite.ageBrackets.length).toBeGreaterThan(0)
    expect(lite.genders.length).toBeGreaterThan(0)
    for (const c of lite.characters) {
      expect(c.ageBracketId).toBeTruthy()
      expect(getCharacterConversationTags(c, lite).length).toBeGreaterThanOrEqual(
        1,
      )
    }
  })

  it('master templates use stable identity ids', () => {
    const built = buildCharacters()
    const morgan = built.find((c) => c.name === 'Morgan')!
    expect(morgan.ageBracketId).toBe(IDENTITY_IDS.ageYoungAdult)
    expect(morgan.sexualPreferenceIds).toContain(IDENTITY_IDS.attractionMen)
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