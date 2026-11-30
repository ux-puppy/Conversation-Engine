import type { Character, Relationship } from '../../schema/entities'
import { MASTER_IDS } from './MASTER_IDS'
import { prefId, skillId, traitId } from './slug'

function traitStrength(name: string, level: number) {
  return { traitId: traitId(name), strength: level }
}

function skillLevel(name: string, level: number) {
  return { skillId: skillId(name), level }
}

function prefValue(name: string, value: number) {
  return { preferenceId: prefId(name), value }
}

export function buildCharacters(): Character[] {
  return [
    {
      id: MASTER_IDS.charMorgan,
      name: 'Morgan',
      description: 'Outgoing, curious, loves debate.',
      traitAssignments: [
        traitStrength('Outgoing', 4),
        traitStrength('Curious', 4),
        traitStrength('Witty', 3),
      ],
      interestValues: [],
      socialPreferenceValues: [
        prefValue('Debate', 2),
        prefValue('Humour', 2),
      ],
      skillLevels: [
        skillLevel('Charisma', 4),
        skillLevel('Humour', 3),
        skillLevel('Communication', 4),
      ],
      emotionalState: { mood: 15, energy: 85, socialBattery: 90 },
      status: 'active',
    },
    {
      id: MASTER_IDS.charRiley,
      name: 'Riley',
      description: 'Warm empath, prefers deep talks.',
      traitAssignments: [
        traitStrength('Warm', 5),
        traitStrength('Empathetic', 4),
        traitStrength('Shy', 2),
      ],
      interestValues: [],
      socialPreferenceValues: [
        prefValue('Emotional disclosure', 2),
        prefValue('Quiet environments', 1),
      ],
      skillLevels: [
        skillLevel('Empathy', 5),
        skillLevel('Active listening', 4),
      ],
      emotionalState: { mood: 10, energy: 70, socialBattery: 65 },
      status: 'active',
    },
    {
      id: MASTER_IDS.charCasey,
      name: 'Casey',
      description: 'Playful flirt with guarded trust.',
      traitAssignments: [
        traitStrength('Playful', 4),
        traitStrength('Flirtatious', 4),
        traitStrength('Suspicious', 2),
      ],
      interestValues: [],
      socialPreferenceValues: [
        prefValue('Romance', 2),
        prefValue('Teasing', 2),
      ],
      skillLevels: [
        skillLevel('Charisma', 4),
        skillLevel('Persuasion', 3),
      ],
      emotionalState: { mood: 20, energy: 80, socialBattery: 75 },
      status: 'active',
    },
    {
      id: MASTER_IDS.charQuinn,
      name: 'Quinn',
      description: 'Intellectual, reserved listener.',
      traitAssignments: [
        traitStrength('Intellectual', 4),
        traitStrength('Reserved', 4),
        traitStrength('Observant', 3),
      ],
      interestValues: [],
      socialPreferenceValues: [
        prefValue('Intellectual discussion', 3),
        prefValue('Personal space', 2),
      ],
      skillLevels: [
        skillLevel('Intelligence', 4),
        skillLevel('Observation', 4),
      ],
      emotionalState: { mood: 0, energy: 60, socialBattery: 50 },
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