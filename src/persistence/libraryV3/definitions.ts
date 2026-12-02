import type {
  DialogueActDefinition,
  TraitDefinition,
} from '../../schema/entities'
import type { z } from 'zod'
import {
  CategoryDefinitionSchema,
  InterestDefinitionSchema,
  PreferenceDefinitionSchema,
  SkillDefinitionSchema,
} from '../../schema/entities'

type CategoryDefinition = z.infer<typeof CategoryDefinitionSchema>
type InterestDefinition = z.infer<typeof InterestDefinitionSchema>
type PreferenceDefinition = z.infer<typeof PreferenceDefinitionSchema>
type SkillDefinition = z.infer<typeof SkillDefinitionSchema>
import { emptyConditionGroup } from '../../schema/conditions'
import { SKILL_CATEGORY_IDS } from '../defaults/buildSkillCategories'
import { V3_IDS } from './ids'

const INTENT_TAGS: Record<string, string[]> = {
  greet: ['initiative', 'social', 'greet'],
  joke: ['playful', 'humor'],
  express: ['social', 'positive'],
  compliment: ['social', 'positive'],
  ask: ['curious', 'social'],
  inform: ['social'],
  respond: ['reactive', 'social'],
  agree: ['reactive', 'social'],
  disagree: ['reactive', 'tense'],
  disclose: ['intimate', 'social'],
  suggest: ['social', 'practical'],
  check_in: ['social', 'caring'],
  apologize: ['reactive', 'social'],
  change_topic: ['social'],
  end: ['closing'],
}

function act(
  id: string,
  name: string,
  intent: string,
  extra: Partial<DialogueActDefinition> = {},
): DialogueActDefinition {
  return {
    id,
    name,
    intent,
    description: extra.description ?? '',
    categoryId: extra.categoryId ?? V3_IDS.catSocial,
    tags: extra.tags ?? INTENT_TAGS[intent] ?? ['social'],
    eligibility: extra.eligibility ?? emptyConditionGroup(),
    baseWeight: extra.baseWeight ?? 10,
    baseScore: extra.baseScore ?? 0,
    effects: extra.effects ?? [],
    enabled: true,
    sortOrder: extra.sortOrder ?? 0,
    endsConversation: extra.endsConversation ?? false,
    ...extra,
  }
}

export function buildV3Categories(): CategoryDefinition[] {
  return [
    {
      id: V3_IDS.catSocial,
      name: 'Social',
      description: 'Everyday conversation moves',
      sortOrder: 0,
    },
    {
      id: V3_IDS.catPlayful,
      name: 'Playful',
      description: 'Humor and lightness',
      sortOrder: 1,
    },
    {
      id: V3_IDS.catIntimate,
      name: 'Intimate',
      description: 'Trust and vulnerability',
      sortOrder: 2,
    },
    {
      id: V3_IDS.catPractical,
      name: 'Practical',
      description: 'Planning and logistics',
      sortOrder: 3,
    },
  ]
}

export function buildV3DialogueActs(): DialogueActDefinition[] {
  return [
    act(V3_IDS.actGreet, 'Say hello', 'greet', {
      baseWeight: 18,
      sortOrder: 0,
      tags: ['initiative', 'social', 'greet'],
      effects: [
        { who: 'target', field: 'mood', delta: 2 },
        { who: 'relationship_ab', field: 'familiarity', delta: 2 },
      ],
    }),
    act(V3_IDS.actJoke, 'Joke', 'joke', {
      baseWeight: 14,
      categoryId: V3_IDS.catPlayful,
      sortOrder: 1,
    }),
    act(V3_IDS.actExpress, 'Express appreciation', 'express', {
      baseWeight: 13,
      sortOrder: 3,
    }),
    act(V3_IDS.actCompliment, 'Compliment', 'compliment', {
      baseWeight: 12,
      sortOrder: 4,
    }),
    act(V3_IDS.actAsk, 'Ask', 'ask', { baseWeight: 17, sortOrder: 5 }),
    act(V3_IDS.actInform, 'Share news', 'inform', { baseWeight: 12, sortOrder: 6 }),
    act(V3_IDS.actRespond, 'Respond', 'respond', {
      baseWeight: 24,
      sortOrder: 7,
    }),
    act(V3_IDS.actAgree, 'Agree', 'agree', { baseWeight: 14, sortOrder: 8 }),
    act(V3_IDS.actDisagree, 'Disagree gently', 'disagree', {
      baseWeight: 8,
      sortOrder: 9,
    }),
    act(V3_IDS.actDisclose, 'Open up', 'disclose', {
      baseWeight: 10,
      categoryId: V3_IDS.catIntimate,
      sortOrder: 10,
    }),
    act(V3_IDS.actSuggest, 'Suggest next step', 'suggest', {
      baseWeight: 11,
      categoryId: V3_IDS.catPractical,
      sortOrder: 11,
    }),
    act(V3_IDS.actCheckIn, 'Check in', 'check_in', {
      baseWeight: 15,
      sortOrder: 12,
    }),
    act(V3_IDS.actApologize, 'Apologize', 'apologize', { baseWeight: 7, sortOrder: 13 }),
    act(V3_IDS.actChangeTopic, 'Change topic', 'change_topic', {
      baseWeight: 9,
      sortOrder: 14,
    }),
    act(V3_IDS.actEnd, 'End conversation', 'end', {
      baseWeight: 5,
      endsConversation: true,
      sortOrder: 15,
    }),
  ]
}

export function buildV3Traits(): TraitDefinition[] {
  return [
    {
      id: V3_IDS.traitWitty,
      name: 'Witty',
      description: 'Quick verbal humor.',
      categoryId: V3_IDS.catPlayful,
      defaultStrength: 3,
      modifiers: [
        { component: 'traitRuleModifiers', amount: 2, appliesToTags: ['humor', 'playful'] },
      ],
      enabled: true,
      sortOrder: 0,
    },
    {
      id: V3_IDS.traitWarm,
      name: 'Warm',
      description: 'Naturally welcoming.',
      defaultStrength: 3,
      modifiers: [{ component: 'emotionalState', amount: 1, appliesToTags: ['social'] }],
      enabled: true,
      sortOrder: 1,
    },
    {
      id: V3_IDS.traitShy,
      name: 'Shy',
      description: 'Slow to open up.',
      defaultStrength: 3,
      modifiers: [{ component: 'traitRuleModifiers', amount: -2, appliesToTags: [] }],
      enabled: true,
      sortOrder: 2,
    },
    {
      id: V3_IDS.traitBlunt,
      name: 'Blunt',
      description: 'Says the quiet part out loud.',
      defaultStrength: 3,
      modifiers: [{ component: 'riskPenalty', amount: 3, appliesToTags: ['tense'] }],
      enabled: true,
      sortOrder: 3,
    },
    {
      id: V3_IDS.traitCurious,
      name: 'Curious',
      description: 'Asks follow-up questions.',
      defaultStrength: 3,
      modifiers: [{ component: 'preferenceMatch', amount: 1, appliesToTags: ['ask'] }],
      enabled: true,
      sortOrder: 4,
    },
    {
      id: V3_IDS.traitDramatic,
      name: 'Dramatic',
      description: 'Big emotional reactions.',
      categoryId: V3_IDS.catPlayful,
      defaultStrength: 3,
      modifiers: [{ component: 'emotionalState', amount: 2, appliesToTags: ['playful'] }],
      enabled: true,
      sortOrder: 5,
    },
    {
      id: V3_IDS.traitPatient,
      name: 'Patient',
      description: 'Lets others finish.',
      defaultStrength: 3,
      modifiers: [{ component: 'deliveryBonus', amount: 1, appliesToTags: ['social'] }],
      enabled: true,
      sortOrder: 6,
    },
    {
      id: V3_IDS.traitCompetitive,
      name: 'Competitive',
      description: 'Games and debates light a spark.',
      defaultStrength: 3,
      modifiers: [{ component: 'traitRuleModifiers', amount: 1, appliesToTags: ['games'] }],
      enabled: true,
      sortOrder: 7,
    },
    {
      id: V3_IDS.traitEmpathetic,
      name: 'Empathetic',
      description: 'Notices emotional tone.',
      defaultStrength: 3,
      modifiers: [{ component: 'relevantSkill', amount: 1, appliesToTags: ['intimate'] }],
      enabled: true,
      sortOrder: 8,
    },
    {
      id: V3_IDS.traitReserved,
      name: 'Reserved',
      description: 'Keeps cards close.',
      defaultStrength: 3,
      modifiers: [{ component: 'traitRuleModifiers', amount: -1, appliesToTags: ['disclose'] }],
      enabled: true,
      sortOrder: 9,
    },
  ]
}

const interest = (
  id: string,
  name: string,
  tags: string[],
  sort: number,
): InterestDefinition => ({
  id,
  name,
  tags,
  description: '',
  enabled: true,
  sortOrder: sort,
})

export function buildV3Interests(): InterestDefinition[] {
  return [
    interest('v3_int_music', 'Music & open mic', ['music'], 0),
    interest('v3_int_art', 'Visual art', ['art'], 1),
    interest('v3_int_games', 'Board games', ['games'], 2),
    interest('v3_int_cooking', 'Cooking & potlucks', ['cooking', 'food'], 3),
    interest('v3_int_books', 'Books & zines', ['books'], 4),
    interest('v3_int_film', 'Films', ['film'], 5),
    interest('v3_int_tech', 'Community tech', ['tech'], 6),
    interest('v3_int_hiking', 'Trails & hikes', ['hiking'], 7),
    interest('v3_int_community', 'Neighborhood events', ['community'], 8),
    interest('v3_int_theatre', 'Theatre', ['theatre'], 9),
    interest('v3_int_coffee', 'Coffee culture', ['coffee'], 10),
    interest('v3_int_photography', 'Photography', ['photography', 'art'], 11),
  ]
}

export function buildV3Preferences(): PreferenceDefinition[] {
  return [
    {
      id: V3_IDS.prefHumour,
      name: 'Enjoys humour',
      description: 'Rewards jokes and playfulness.',
      scaleMin: -3,
      scaleMax: 3,
      enabled: true,
      sortOrder: 0,
    },
    {
      id: V3_IDS.prefDeepTalk,
      name: 'Deep conversation',
      description: 'Likes disclosure and substance.',
      scaleMin: -3,
      scaleMax: 3,
      enabled: true,
      sortOrder: 1,
    },
    {
      id: V3_IDS.prefDebate,
      name: 'Friendly debate',
      description: 'Okay with disagreement.',
      scaleMin: -3,
      scaleMax: 3,
      enabled: true,
      sortOrder: 2,
    },
    {
      id: V3_IDS.prefCalm,
      name: 'Calm energy',
      description: 'Prefers low-drama tone.',
      scaleMin: -3,
      scaleMax: 3,
      enabled: true,
      sortOrder: 3,
    },
    {
      id: V3_IDS.prefAdventure,
      name: 'Try new things',
      description: 'Open to suggestions and plans.',
      scaleMin: -3,
      scaleMax: 3,
      enabled: true,
      sortOrder: 4,
    },
  ]
}

const skill = (
  id: string,
  name: string,
  categoryId: string,
  tags: string[],
  sort: number,
): SkillDefinition => ({
  id,
  name,
  description: '',
  categoryId,
  applicableActionTags: tags,
  scaleMin: 0,
  scaleMax: 5,
  enabled: true,
  sortOrder: sort,
})

export function buildV3Skills(): SkillDefinition[] {
  return [
    skill(V3_IDS.skillHumour, 'Humour', SKILL_CATEGORY_IDS.social, ['humor', 'playful'], 0),
    skill(V3_IDS.skillEmpathy, 'Empathy', SKILL_CATEGORY_IDS.emotional, ['social', 'intimate'], 1),
    skill(V3_IDS.skillCharisma, 'Charisma', SKILL_CATEGORY_IDS.social, ['social', 'initiative'], 2),
    skill(V3_IDS.skillListening, 'Active listening', SKILL_CATEGORY_IDS.communication, ['social', 'reactive'], 3),
    skill(V3_IDS.skillCommunication, 'Communication', SKILL_CATEGORY_IDS.communication, ['social'], 4),
    skill(V3_IDS.skillCooking, 'Cooking', SKILL_CATEGORY_IDS.life, ['cooking', 'food'], 5),
    skill(V3_IDS.skillStorytelling, 'Storytelling', SKILL_CATEGORY_IDS.communication, ['inform', 'disclose'], 6),
    skill(V3_IDS.skillConflict, 'Conflict resolution', SKILL_CATEGORY_IDS.mind, ['tense', 'disagree'], 7),
  ]
}