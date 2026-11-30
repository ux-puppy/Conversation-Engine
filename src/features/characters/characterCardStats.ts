import {
  resolveAgeBracketLabel,
  resolveGenderLabel,
  resolveSexualPreferenceLabels,
} from '../../schema/characterIdentity'
import type { Character, Project } from '../../schema/entities'

const EMOTIONAL_BASELINE = {
  mood: 0,
  energy: 80,
  socialBattery: 80,
} as const

export type CharacterStatHighlight = {
  kind: 'trait' | 'interest' | 'preference' | 'skill' | 'mood'
  name: string
  value: number
  delta: number
}

export type CharacterOutlierGroup = {
  kind: CharacterStatHighlight['kind']
  title: string
  items: CharacterStatHighlight[]
}

type BaselineSide = 'above' | 'below'

const OUTLIER_GROUP_ORDER: Array<{
  kind: CharacterStatHighlight['kind']
  title: string
}> = [
  { kind: 'trait', title: 'Traits' },
  { kind: 'interest', title: 'Interests' },
  { kind: 'preference', title: 'Preferences' },
  { kind: 'skill', title: 'Skills' },
  { kind: 'mood', title: 'State' },
]

function collectCharacterBaselineHighlights(
  character: Character,
  project: Project,
  side: BaselineSide,
): CharacterStatHighlight[] {
  const out: CharacterStatHighlight[] = []
  const above = side === 'above'

  for (const t of character.traitAssignments) {
    const def = project.traits.find((x) => x.id === t.traitId)
    if (!def?.enabled) continue
    const base = def.defaultStrength ?? 3
    const delta = t.strength - base
    if (above ? delta > 0 : delta < 0) {
      out.push({
        kind: 'trait',
        name: def.name,
        value: t.strength,
        delta,
      })
    }
  }

  for (const i of character.interestValues) {
    const def = project.interests.find((x) => x.id === i.interestId)
    if (!def?.enabled) continue
    if (above ? i.value > 0 : i.value < 0) {
      out.push({
        kind: 'interest',
        name: def.name,
        value: i.value,
        delta: i.value,
      })
    }
  }

  for (const p of character.socialPreferenceValues) {
    const def = project.preferences.find((x) => x.id === p.preferenceId)
    if (!def?.enabled) continue
    if (above ? p.value > 0 : p.value < 0) {
      out.push({
        kind: 'preference',
        name: def.name,
        value: p.value,
        delta: p.value,
      })
    }
  }

  for (const s of character.skillLevels) {
    const def = project.skills.find((x) => x.id === s.skillId)
    if (!def?.enabled) continue
    if (above ? s.level > 0 : s.level < 0) {
      out.push({
        kind: 'skill',
        name: def.name,
        value: s.level,
        delta: s.level,
      })
    }
  }

  const { mood, energy, socialBattery } = character.emotionalState
  const moodDelta = mood - EMOTIONAL_BASELINE.mood
  if (above ? moodDelta > 0 : moodDelta < 0) {
    out.push({
      kind: 'mood',
      name: 'Mood',
      value: mood,
      delta: moodDelta,
    })
  }
  const energyDelta = energy - EMOTIONAL_BASELINE.energy
  if (above ? energyDelta > 0 : energyDelta < 0) {
    out.push({
      kind: 'mood',
      name: 'Energy',
      value: energy,
      delta: energyDelta,
    })
  }
  const socialDelta = socialBattery - EMOTIONAL_BASELINE.socialBattery
  if (above ? socialDelta > 0 : socialDelta < 0) {
    out.push({
      kind: 'mood',
      name: 'Social',
      value: socialBattery,
      delta: socialDelta,
    })
  }

  out.sort((a, b) =>
    above
      ? b.delta - a.delta || a.name.localeCompare(b.name)
      : a.delta - b.delta || a.name.localeCompare(b.name),
  )
  return out
}

export function getCharacterAboveBaselineHighlights(
  character: Character,
  project: Project,
): CharacterStatHighlight[] {
  return collectCharacterBaselineHighlights(character, project, 'above')
}

export function getCharacterBelowBaselineHighlights(
  character: Character,
  project: Project,
): CharacterStatHighlight[] {
  return collectCharacterBaselineHighlights(character, project, 'below')
}

export function getCharacterOutlierGroups(
  character: Character,
  project: Project,
): CharacterOutlierGroup[] {
  const outliers = [
    ...getCharacterAboveBaselineHighlights(character, project),
    ...getCharacterBelowBaselineHighlights(character, project),
  ]

  return OUTLIER_GROUP_ORDER.map(({ kind, title }) => {
    const items = outliers
      .filter((h) => h.kind === kind)
      .sort(
        (a, b) =>
          Math.abs(b.delta) - Math.abs(a.delta) || a.name.localeCompare(b.name),
      )
    return { kind, title, items }
  }).filter((g) => g.items.length > 0)
}

export function getCharacterMetaLine(
  character: Character,
  project: Project,
): string[] {
  const parts: string[] = []
  const age = resolveAgeBracketLabel(project, character.ageBracketId)
  if (age) parts.push(age)
  else if (character.age != null) parts.push(String(character.age))
  const gender = resolveGenderLabel(project, character.genderId)
  if (gender) parts.push(gender)
  if (character.pronouns?.trim()) parts.push(character.pronouns.trim())
  const prefs = resolveSexualPreferenceLabels(
    project,
    character.sexualPreferenceIds,
  )
  if (prefs.length) parts.push(prefs.join(', '))
  return parts
}

export function formatHighlightDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`
}