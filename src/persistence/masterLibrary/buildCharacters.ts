import type { Character, Relationship } from '../../schema/entities'
import { IDENTITY_IDS } from './identityIds'
import { MASTER_IDS } from './MASTER_IDS'
import { interestId, prefId, skillId, traitId } from './slug'

function traitStrength(name: string, level: number) {
  return { traitId: traitId(name), strength: level }
}

function skillLevel(name: string, level: number) {
  return { skillId: skillId(name), level }
}

function prefValue(name: string, value: number) {
  return { preferenceId: prefId(name), value }
}

function interestValue(name: string, value: number) {
  return { interestId: interestId(name), value }
}

export function buildCharacters(): Character[] {
  return [
    {
      id: MASTER_IDS.charMorgan,
      name: 'Morgan',
      ageBracketId: IDENTITY_IDS.ageYoungAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'she/her',
      sexualPreferenceIds: [
        IDENTITY_IDS.attractionMen,
        IDENTITY_IDS.attractionWomen,
      ],
      description: 'Outgoing, curious, loves debate.',
      traitAssignments: [
        traitStrength('Outgoing', 4),
        traitStrength('Curious', 4),
        traitStrength('Witty', 3),
      ],
      interestValues: [
        interestValue('Music and emotions', 3),
        interestValue('Gaming', 2),
        interestValue('Board games', 2),
      ],
      socialPreferenceValues: [
        prefValue('Debate', 2),
        prefValue('Humour', 2),
      ],
      skillLevels: [
        skillLevel('Charisma', 4),
        skillLevel('Humour', 3),
        skillLevel('Communication', 4),
      ],
      emotionalState: {
        mood: 15,
        happiness: 20,
        flirtiness: 8,
        anger: -5,
        anxiety: -5,
        playfulness: 15,
        energy: 85,
        socialBattery: 90,
      },
      status: 'active',
    },
    {
      id: MASTER_IDS.charRiley,
      name: 'Riley',
      ageBracketId: IDENTITY_IDS.ageYoungAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'she/her',
      sexualPreferenceIds: [IDENTITY_IDS.attractionMen],
      description: 'Warm empath, prefers deep talks.',
      traitAssignments: [
        traitStrength('Warm', 5),
        traitStrength('Empathetic', 4),
        traitStrength('Shy', 2),
      ],
      interestValues: [
        interestValue('Music and emotions', 3),
        interestValue('Books', 3),
        interestValue('Romance novels', 2),
      ],
      socialPreferenceValues: [
        prefValue('Emotional disclosure', 2),
        prefValue('Quiet environments', 1),
      ],
      skillLevels: [
        skillLevel('Empathy', 5),
        skillLevel('Active listening', 4),
      ],
      emotionalState: {
        mood: 10,
        happiness: 5,
        flirtiness: 0,
        anger: 0,
        anxiety: 8,
        playfulness: 5,
        energy: 70,
        socialBattery: 65,
      },
      status: 'active',
    },
    {
      id: MASTER_IDS.charCasey,
      name: 'Casey',
      ageBracketId: IDENTITY_IDS.ageAdult,
      genderId: IDENTITY_IDS.genderMale,
      pronouns: 'he/him',
      sexualPreferenceIds: [IDENTITY_IDS.attractionWomen],
      description: 'Playful flirt with guarded trust.',
      traitAssignments: [
        traitStrength('Playful', 4),
        traitStrength('Flirtatious', 4),
        traitStrength('Suspicious', 2),
      ],
      interestValues: [
        interestValue('Gaming', 2),
        interestValue('Board games', 2),
        interestValue('Music and emotions', 2),
      ],
      socialPreferenceValues: [
        prefValue('Romance', 2),
        prefValue('Teasing', 2),
      ],
      skillLevels: [
        skillLevel('Charisma', 4),
        skillLevel('Persuasion', 3),
      ],
      emotionalState: {
        mood: 20,
        happiness: 22,
        flirtiness: 12,
        anger: -8,
        anxiety: -10,
        playfulness: 18,
        energy: 80,
        socialBattery: 75,
      },
      status: 'active',
    },
    {
      id: MASTER_IDS.charQuinn,
      name: 'Quinn',
      ageBracketId: IDENTITY_IDS.ageAdult,
      genderId: IDENTITY_IDS.genderMale,
      pronouns: 'he/him',
      sexualPreferenceIds: [
        IDENTITY_IDS.attractionWomen,
        IDENTITY_IDS.attractionNonbinary,
      ],
      description: 'Intellectual, reserved listener.',
      traitAssignments: [
        traitStrength('Intellectual', 4),
        traitStrength('Reserved', 4),
        traitStrength('Observant', 3),
      ],
      interestValues: [
        interestValue('Science', 3),
        interestValue('Philosophy', 3),
        interestValue('Books', 2),
      ],
      socialPreferenceValues: [
        prefValue('Intellectual discussion', 3),
        prefValue('Personal space', 2),
      ],
      skillLevels: [
        skillLevel('Intelligence', 4),
        skillLevel('Observation', 4),
      ],
      emotionalState: {
        mood: 0,
        happiness: -8,
        flirtiness: -12,
        anger: 5,
        anxiety: 15,
        playfulness: -5,
        energy: 60,
        socialBattery: 50,
      },
      status: 'active',
    },
  ]
}

export function buildRelationships(characters: Character[]): Relationship[] {
  const ids = characters.map((c) => c.id)
  const rels: Relationship[] = []
  let n = 0
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue
      rels.push({
        id: `rel_${n++}`,
        sourceCharacterId: a,
        targetCharacterId: b,
        affinity: 5,
        trust: 30,
        familiarity: 20,
        narrativeFlags: [],
      })
    }
  }
  return rels
}