import { IDENTITY_IDS } from '../persistence/masterLibrary/identityIds'
import type { Character, Project } from './entities'

export type CharacterIdentityFields = Pick<
  Character,
  'ageBracketId' | 'genderId' | 'sexualPreferenceIds' | 'pronouns'
>

const ROMANTIC_ACTION_TAGS = new Set([
  'romantic',
  'romance',
  'flirt',
  'romantic_actions',
])

function enabledIdentityOption<T extends { id: string; enabled?: boolean }>(
  list: T[],
  id: string | undefined,
): T | undefined {
  if (!id) return undefined
  const item = list.find((x) => x.id === id)
  if (!item || item.enabled === false) return undefined
  return item
}

export function resolveAgeBracketLabel(
  project: Project,
  ageBracketId: string | undefined,
): string {
  return enabledIdentityOption(project.ageBrackets, ageBracketId)?.name ?? ''
}

export function resolveGenderLabel(
  project: Project,
  genderId: string | undefined,
): string {
  return enabledIdentityOption(project.genders, genderId)?.name ?? ''
}

export function resolveSexualPreferenceLabels(
  project: Project,
  ids: string[] | undefined,
): string[] {
  const out: string[] = []
  for (const id of ids ?? []) {
    const def = enabledIdentityOption(project.sexualAttractions, id)
    if (def) out.push(def.name)
  }
  return out
}

export function identityOptionsForPicker(
  options: { id: string; name: string; enabled?: boolean; sortOrder?: number }[],
): { value: string; label: string }[] {
  return [...options]
    .filter((o) => o.enabled !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((o) => ({ value: o.id, label: o.name }))
}

/** Tags used by actions, conditions, and LLM prompts. */
export function getCharacterConversationTags(
  character: CharacterIdentityFields,
  project: Project,
): string[] {
  const tags: string[] = []
  const age = enabledIdentityOption(project.ageBrackets, character.ageBracketId)
  if (age?.conversationTag) tags.push(age.conversationTag)
  const gender = enabledIdentityOption(project.genders, character.genderId)
  if (gender?.conversationTag) tags.push(gender.conversationTag)
  for (const id of character.sexualPreferenceIds ?? []) {
    const pref = enabledIdentityOption(project.sexualAttractions, id)
    if (pref?.conversationTag) tags.push(pref.conversationTag)
  }
  return tags
}

function targetAttractedToActor(
  project: Project,
  target: CharacterIdentityFields,
  actor: CharacterIdentityFields,
): boolean {
  if (!actor.genderId) return false
  const prefs = target.sexualPreferenceIds ?? []
  if (!prefs.length) return false
  for (const prefId of prefs) {
    const pref = enabledIdentityOption(project.sexualAttractions, prefId)
    if (!pref) continue
    if ((pref.compatibleGenderIds ?? []).includes(actor.genderId)) return true
    if (
      (pref.compatibleGenderIds ?? []).length === 0 &&
      pref.conversationTag.includes('nonbinary')
    ) {
      return true
    }
  }
  return false
}

/** When a romantic-tagged action targets someone, prefs + tags adjust fit. */
export function romanticIdentityScoreBonus(
  actor: CharacterIdentityFields,
  target: CharacterIdentityFields,
  actionTags: string[],
  project: Project,
): number {
  if (!actionTags.some((t) => ROMANTIC_ACTION_TAGS.has(t))) return 0

  let bonus = 0
  if (targetAttractedToActor(project, target, actor)) bonus += 5
  else if ((target.sexualPreferenceIds ?? []).length > 0) bonus -= 4

  const targetTags = getCharacterConversationTags(target, project)
  const actorTags = getCharacterConversationTags(actor, project)
  const tagOverlap = actionTags.filter(
    (t) => targetTags.includes(t) || actorTags.includes(t),
  )
  bonus += tagOverlap.length * 2

  return bonus
}

export function formatIdentityForPrompt(
  character: CharacterIdentityFields,
  project: Project,
): string[] {
  const lines: string[] = []
  const age = resolveAgeBracketLabel(project, character.ageBracketId)
  if (age) lines.push(`- Age bracket: ${age}`)
  const gender = resolveGenderLabel(project, character.genderId)
  if (gender) lines.push(`- Gender: ${gender}`)
  if (character.pronouns?.trim()) {
    lines.push(`- Pronouns: ${character.pronouns.trim()}`)
  }
  const prefLabels = resolveSexualPreferenceLabels(
    project,
    character.sexualPreferenceIds,
  )
  if (prefLabels.length) {
    lines.push(`- Attracted to: ${prefLabels.join(', ')}`)
  }
  const tags = getCharacterConversationTags(character, project)
  if (tags.length) {
    lines.push(`- Identity tags: ${tags.join(', ')}`)
  }
  return lines
}

export function ageBracketFromLegacyAge(age: number): string {
  if (age < 13) return IDENTITY_IDS.ageChild
  if (age < 18) return IDENTITY_IDS.ageTeen
  if (age < 26) return IDENTITY_IDS.ageYoungAdult
  if (age < 45) return IDENTITY_IDS.ageAdult
  if (age < 60) return IDENTITY_IDS.ageMiddleAged
  return IDENTITY_IDS.ageSenior
}

export function normalizeLegacyGenderId(
  raw: string | undefined,
): string | undefined {
  if (!raw?.trim()) return undefined
  const g = raw.trim().toLowerCase()
  if (g === 'male' || g === 'man' || g === 'm' || g === 'he' || g === 'he/him') {
    return IDENTITY_IDS.genderMale
  }
  if (
    g === 'female' ||
    g === 'woman' ||
    g === 'f' ||
    g === 'she' ||
    g === 'she/her'
  ) {
    return IDENTITY_IDS.genderFemale
  }
  return undefined
}

export function defaultPronounsForGenderId(
  genderId: string | undefined,
): string | undefined {
  if (genderId === IDENTITY_IDS.genderFemale) return 'she/her'
  if (genderId === IDENTITY_IDS.genderMale) return 'he/him'
  return undefined
}

const LEGACY_AGE_BRACKET_IDS: Record<string, string> = {
  child: IDENTITY_IDS.ageChild,
  teen: IDENTITY_IDS.ageTeen,
  young_adult: IDENTITY_IDS.ageYoungAdult,
  adult: IDENTITY_IDS.ageAdult,
  middle_aged: IDENTITY_IDS.ageMiddleAged,
  senior: IDENTITY_IDS.ageSenior,
}

const LEGACY_GENDER_IDS: Record<string, string> = {
  male: IDENTITY_IDS.genderMale,
  female: IDENTITY_IDS.genderFemale,
}

const LEGACY_ATTRACTION_IDS: Record<string, string> = {
  men: IDENTITY_IDS.attractionMen,
  women: IDENTITY_IDS.attractionWomen,
  nonbinary: IDENTITY_IDS.attractionNonbinary,
}

export function migrateCharacterIdentityFields(
  character: Character & {
    ageBracket?: string
    gender?: string
    sexualPreferences?: string[]
  },
): Character {
  let ageBracketId = character.ageBracketId
  if (!ageBracketId && character.ageBracket) {
    ageBracketId = LEGACY_AGE_BRACKET_IDS[character.ageBracket]
  }
  if (!ageBracketId && character.age != null) {
    ageBracketId = ageBracketFromLegacyAge(character.age)
  }

  let genderId = character.genderId
  if (!genderId && character.gender) {
    genderId =
      LEGACY_GENDER_IDS[character.gender] ??
      normalizeLegacyGenderId(character.gender)
  }

  let sexualPreferenceIds = character.sexualPreferenceIds ?? []
  if (
    sexualPreferenceIds.length === 0 &&
    character.sexualPreferences?.length
  ) {
    sexualPreferenceIds = character.sexualPreferences
      .map((p) => LEGACY_ATTRACTION_IDS[p])
      .filter((x): x is string => Boolean(x))
  }

  let pronouns = character.pronouns?.trim() || undefined
  if (!pronouns && genderId) {
    pronouns = defaultPronounsForGenderId(genderId)
  }

  return {
    ...character,
    ageBracketId,
    genderId,
    pronouns,
    sexualPreferenceIds,
  }
}