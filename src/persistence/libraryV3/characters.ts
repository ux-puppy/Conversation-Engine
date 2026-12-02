import type { Character, Relationship } from '../../schema/entities'
import { IDENTITY_IDS } from '../defaults/identityIds'
import { V3_IDS } from './ids'

const defaultMood = {
  mood: 10,
  happiness: 10,
  flirtiness: 0,
  anger: 0,
  anxiety: 5,
  playfulness: 15,
  energy: 70,
  socialBattery: 65,
}

export function buildV3Characters(): Character[] {
  return [
    {
      id: V3_IDS.charMorgan,
      name: 'Morgan',
      ageBracketId: IDENTITY_IDS.ageAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'she/her',
      sexualPreferenceIds: [
        IDENTITY_IDS.attractionMen,
        IDENTITY_IDS.attractionWomen,
      ],
      description: 'Event host who knows everyone’s order.',
      traitAssignments: [
        { traitId: V3_IDS.traitWarm, strength: 4 },
        { traitId: V3_IDS.traitCurious, strength: 3 },
      ],
      interestValues: [
        { interestId: 'v3_int_community', value: 3 },
        { interestId: 'v3_int_music', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefAdventure, value: 2 },
        { preferenceId: V3_IDS.prefHumour, value: 1 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillCharisma, level: 4 },
        { skillId: V3_IDS.skillCommunication, level: 4 },
      ],
      emotionalState: { ...defaultMood, mood: 22, playfulness: 25 },
      status: 'active',
    },
    {
      id: V3_IDS.charRiley,
      name: 'Riley',
      ageBracketId: IDENTITY_IDS.ageYoungAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'they/them',
      sexualPreferenceIds: [IDENTITY_IDS.attractionNonbinary, IDENTITY_IDS.attractionWomen],
      description: 'Painter; lives for critique night and quiet corners.',
      traitAssignments: [
        { traitId: V3_IDS.traitShy, strength: 3 },
        { traitId: V3_IDS.traitEmpathetic, strength: 4 },
      ],
      interestValues: [
        { interestId: 'v3_int_art', value: 3 },
        { interestId: 'v3_int_books', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefDeepTalk, value: 2 },
        { preferenceId: V3_IDS.prefCalm, value: 1 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillEmpathy, level: 4 },
        { skillId: V3_IDS.skillStorytelling, level: 3 },
      ],
      emotionalState: { ...defaultMood, anxiety: 15, mood: 5 },
      status: 'active',
    },
    {
      id: V3_IDS.charCasey,
      name: 'Casey',
      ageBracketId: IDENTITY_IDS.ageAdult,
      genderId: IDENTITY_IDS.genderMale,
      pronouns: 'he/him',
      sexualPreferenceIds: [IDENTITY_IDS.attractionWomen],
      description: 'Barista, dry humor, controls the playlist.',
      traitAssignments: [
        { traitId: V3_IDS.traitWitty, strength: 4 },
        { traitId: V3_IDS.traitBlunt, strength: 2 },
      ],
      interestValues: [
        { interestId: 'v3_int_coffee', value: 3 },
        { interestId: 'v3_int_music', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefHumour, value: 2 },
        { preferenceId: V3_IDS.prefDebate, value: 1 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillHumour, level: 4 },
        { skillId: V3_IDS.skillCooking, level: 3 },
      ],
      emotionalState: { ...defaultMood, mood: 12, playfulness: 20 },
      status: 'active',
    },
    {
      id: V3_IDS.charQuinn,
      name: 'Quinn',
      ageBracketId: IDENTITY_IDS.ageYoungAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'she/her',
      sexualPreferenceIds: [IDENTITY_IDS.attractionWomen, IDENTITY_IDS.attractionMen],
      description: 'Board-game evangelist and rules lawyer (reformed).',
      traitAssignments: [
        { traitId: V3_IDS.traitCompetitive, strength: 4 },
        { traitId: V3_IDS.traitCurious, strength: 3 },
      ],
      interestValues: [
        { interestId: 'v3_int_games', value: 3 },
        { interestId: 'v3_int_tech', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefDebate, value: 2 },
        { preferenceId: V3_IDS.prefHumour, value: 1 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillConflict, level: 3 },
        { skillId: V3_IDS.skillCommunication, level: 3 },
      ],
      emotionalState: { ...defaultMood, energy: 80, playfulness: 30 },
      status: 'active',
    },
    {
      id: V3_IDS.charJesse,
      name: 'Jesse',
      ageBracketId: IDENTITY_IDS.ageYoungAdult,
      genderId: IDENTITY_IDS.genderMale,
      pronouns: 'he/him',
      sexualPreferenceIds: [IDENTITY_IDS.attractionWomen],
      description: 'New volunteer still learning names.',
      traitAssignments: [
        { traitId: V3_IDS.traitShy, strength: 2 },
        { traitId: V3_IDS.traitWarm, strength: 3 },
      ],
      interestValues: [
        { interestId: 'v3_int_community', value: 2 },
        { interestId: 'v3_int_hiking', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefCalm, value: 2 },
        { preferenceId: V3_IDS.prefAdventure, value: 1 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillListening, level: 3 },
        { skillId: V3_IDS.skillCommunication, level: 2 },
      ],
      emotionalState: { ...defaultMood, anxiety: 12 },
      status: 'active',
    },
    {
      id: V3_IDS.charPriya,
      name: 'Priya',
      ageBracketId: IDENTITY_IDS.ageAdult,
      genderId: IDENTITY_IDS.genderFemale,
      pronouns: 'she/her',
      sexualPreferenceIds: [IDENTITY_IDS.attractionMen],
      description: 'Singer-songwriter; open-mic regular.',
      traitAssignments: [
        { traitId: V3_IDS.traitDramatic, strength: 3 },
        { traitId: V3_IDS.traitEmpathetic, strength: 3 },
      ],
      interestValues: [
        { interestId: 'v3_int_music', value: 3 },
        { interestId: 'v3_int_theatre', value: 2 },
      ],
      socialPreferenceValues: [
        { preferenceId: V3_IDS.prefDeepTalk, value: 1 },
        { preferenceId: V3_IDS.prefHumour, value: 2 },
      ],
      skillLevels: [
        { skillId: V3_IDS.skillStorytelling, level: 4 },
        { skillId: V3_IDS.skillCharisma, level: 3 },
      ],
      emotionalState: { ...defaultMood, mood: 18, flirtiness: 8 },
      status: 'active',
    },
  ]
}

function rel(
  source: string,
  target: string,
  patch: Partial<Relationship>,
): Relationship {
  return {
    id: `v3_rel_${source}_${target}`,
    sourceCharacterId: source,
    targetCharacterId: target,
    affinity: patch.affinity ?? 10,
    trust: patch.trust ?? 25,
    familiarity: patch.familiarity ?? 20,
    narrativeFlags: patch.narrativeFlags ?? [],
    ...patch,
  }
}

/** Directional edges for the regulars at the arts center. */
export function buildV3Relationships(): Relationship[] {
  const ids = [
    V3_IDS.charMorgan,
    V3_IDS.charRiley,
    V3_IDS.charCasey,
    V3_IDS.charQuinn,
    V3_IDS.charJesse,
    V3_IDS.charPriya,
  ]
  const pairs: Relationship[] = []
  const mesh: [string, string, Partial<Relationship>][] = [
    [V3_IDS.charMorgan, V3_IDS.charCasey, { affinity: 35, trust: 60, familiarity: 70 }],
    [V3_IDS.charCasey, V3_IDS.charMorgan, { affinity: 30, trust: 55, familiarity: 70 }],
    [V3_IDS.charMorgan, V3_IDS.charPriya, { affinity: 28, trust: 50, familiarity: 55 }],
    [V3_IDS.charPriya, V3_IDS.charMorgan, { affinity: 32, trust: 48, familiarity: 50 }],
    [V3_IDS.charRiley, V3_IDS.charQuinn, { affinity: 18, trust: 40, familiarity: 45 }],
    [V3_IDS.charQuinn, V3_IDS.charRiley, { affinity: 22, trust: 42, familiarity: 45 }],
    [V3_IDS.charCasey, V3_IDS.charQuinn, { affinity: 15, trust: 35, familiarity: 50 }],
    [V3_IDS.charQuinn, V3_IDS.charCasey, { affinity: 12, trust: 30, familiarity: 48 }],
    [V3_IDS.charJesse, V3_IDS.charMorgan, { affinity: 20, trust: 30, familiarity: 15 }],
    [V3_IDS.charMorgan, V3_IDS.charJesse, { affinity: 25, trust: 35, familiarity: 18 }],
    [V3_IDS.charPriya, V3_IDS.charRiley, { affinity: 24, trust: 45, familiarity: 40 }],
    [V3_IDS.charRiley, V3_IDS.charPriya, { affinity: 26, trust: 44, familiarity: 38 }],
    [V3_IDS.charJesse, V3_IDS.charQuinn, { affinity: 14, trust: 28, familiarity: 12 }],
    [V3_IDS.charQuinn, V3_IDS.charJesse, { affinity: 16, trust: 30, familiarity: 14 }],
  ]
  const cast = new Set<string>(ids)
  for (const [a, b, p] of mesh) {
    if (cast.has(a) && cast.has(b)) pairs.push(rel(a, b, p))
  }
  return pairs
}