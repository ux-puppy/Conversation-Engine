import type { SkillCategoryDefinition } from '../../schema/entities'

export const SKILL_CATEGORY_IDS = {
  communication: 'scat_communication',
  social: 'scat_social',
  emotional: 'scat_emotional',
  mind: 'scat_mind',
  creative: 'scat_creative',
  life: 'scat_life',
} as const

export function buildDefaultSkillCategories(): SkillCategoryDefinition[] {
  return [
    {
      id: SKILL_CATEGORY_IDS.communication,
      name: 'Communication',
      description: 'Listening, speaking clearly, and persuasion.',
      enabled: true,
      sortOrder: 0,
    },
    {
      id: SKILL_CATEGORY_IDS.social,
      name: 'Social',
      description: 'Charm, humour, confidence, and social awareness.',
      enabled: true,
      sortOrder: 1,
    },
    {
      id: SKILL_CATEGORY_IDS.emotional,
      name: 'Emotional',
      description: 'Empathy and reading feelings.',
      enabled: true,
      sortOrder: 2,
    },
    {
      id: SKILL_CATEGORY_IDS.mind,
      name: 'Mind & analysis',
      description: 'Reasoning, observation, and resolving disputes.',
      enabled: true,
      sortOrder: 3,
    },
    {
      id: SKILL_CATEGORY_IDS.creative,
      name: 'Creative & arts',
      description: 'Music, visuals, and making things.',
      enabled: true,
      sortOrder: 4,
    },
    {
      id: SKILL_CATEGORY_IDS.life,
      name: 'Life skills',
      description: 'Cooking, home, and everyday practical abilities.',
      enabled: true,
      sortOrder: 5,
    },
  ]
}

/** Default category per skill name (master catalog). */
export const SKILL_NAME_TO_CATEGORY_ID: Record<string, string> = {
  Charisma: SKILL_CATEGORY_IDS.social,
  Humour: SKILL_CATEGORY_IDS.social,
  Empathy: SKILL_CATEGORY_IDS.emotional,
  Intelligence: SKILL_CATEGORY_IDS.mind,
  Creativity: SKILL_CATEGORY_IDS.creative,
  Communication: SKILL_CATEGORY_IDS.communication,
  Persuasion: SKILL_CATEGORY_IDS.communication,
  Storytelling: SKILL_CATEGORY_IDS.communication,
  'Active listening': SKILL_CATEGORY_IDS.communication,
  'Emotional intelligence': SKILL_CATEGORY_IDS.emotional,
  'Conflict resolution': SKILL_CATEGORY_IDS.mind,
  Negotiation: SKILL_CATEGORY_IDS.communication,
  Observation: SKILL_CATEGORY_IDS.mind,
  Leadership: SKILL_CATEGORY_IDS.social,
  'Social awareness': SKILL_CATEGORY_IDS.social,
  Confidence: SKILL_CATEGORY_IDS.social,
  Assertiveness: SKILL_CATEGORY_IDS.social,
  Diplomacy: SKILL_CATEGORY_IDS.communication,
  'Deception detection': SKILL_CATEGORY_IDS.mind,
  Cooking: SKILL_CATEGORY_IDS.life,
  Baking: SKILL_CATEGORY_IDS.life,
  'Playing guitar': SKILL_CATEGORY_IDS.creative,
  'Playing piano': SKILL_CATEGORY_IDS.creative,
  Singing: SKILL_CATEGORY_IDS.creative,
  Gardening: SKILL_CATEGORY_IDS.life,
  Photography: SKILL_CATEGORY_IDS.creative,
}

export function skillCategoryIdForName(name: string): string | undefined {
  return SKILL_NAME_TO_CATEGORY_ID[name]
}