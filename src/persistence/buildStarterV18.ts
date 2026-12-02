import type {
  DialogueActDefinition,
  DialogueLine,
  Project,
} from '../schema/entities'
import { SCHEMA_VERSION } from '../schema/entities'
import { STARTER_IDS } from './starterIds'
import { defaultLlmRepliesEnabled } from './llmEnabledPreference'
import { buildIdentityLibraries } from './defaults/buildIdentityLibraries'
import { IDENTITY_IDS } from './defaults/identityIds'
import { buildDefaultFeelingStats } from './buildDefaultFeelingStats'
import { buildDefaultRelationshipProperties } from './buildDefaultRelationshipProperties'
import { buildDefaultSkillCategories } from './defaults/buildSkillCategories'

export const ACT_IDS = {
  greet: 'act_greet',
  joke: 'act_joke',
  express: 'act_express',
  ask: 'act_ask',
  inform: 'act_inform',
  respond: 'act_respond',
  agree: 'act_agree',
  disagree: 'act_disagree',
  disclose: 'act_disclose',
  suggest: 'act_suggest',
  changeTopic: 'act_change_topic',
  end: 'act_end',
} as const

const INTENT_TAGS: Record<string, string[]> = {
  greet: ['initiative', 'social'],
  joke: ['playful', 'humor'],
  express: ['social', 'positive'],
  ask: ['curious', 'social'],
  inform: ['social'],
  respond: ['reactive', 'social'],
  agree: ['reactive', 'social'],
  disagree: ['reactive', 'tense'],
  disclose: ['intimate', 'social'],
  suggest: ['social'],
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
    description: '',
    categoryId: STARTER_IDS.catSocial,
    tags: INTENT_TAGS[intent] ?? ['social'],
    eligibility: { type: 'group', op: 'AND', children: [] },
    baseWeight: extra.baseWeight ?? 10,
    baseScore: extra.baseScore ?? 0,
    effects: extra.effects ?? [],
    enabled: true,
    sortOrder: extra.sortOrder ?? 0,
    endsConversation: extra.endsConversation ?? false,
    ...extra,
  }
}

export function buildStarterDialogueActs(): DialogueActDefinition[] {
  return [
    act(ACT_IDS.greet, 'Greet', 'greet', {
      baseWeight: 18,
      tags: ['initiative', 'social', 'greet'],
    }),
    act(ACT_IDS.joke, 'Joke', 'joke', {
      baseWeight: 14,
      categoryId: STARTER_IDS.catPlayful,
    }),
    act(ACT_IDS.express, 'Express appreciation', 'express', { baseWeight: 12 }),
    act(ACT_IDS.ask, 'Ask', 'ask', { baseWeight: 16 }),
    act(ACT_IDS.inform, 'Inform', 'inform', { baseWeight: 12 }),
    act(ACT_IDS.respond, 'Respond', 'respond', {
      baseWeight: 22,
      tags: ['reactive', 'social'],
    }),
    act(ACT_IDS.agree, 'Agree', 'agree', { baseWeight: 14 }),
    act(ACT_IDS.disagree, 'Disagree', 'disagree', { baseWeight: 8 }),
    act(ACT_IDS.disclose, 'Disclose', 'disclose', { baseWeight: 10 }),
    act(ACT_IDS.suggest, 'Suggest', 'suggest', { baseWeight: 11 }),
    act(ACT_IDS.changeTopic, 'Change topic', 'change_topic', { baseWeight: 9 }),
    act(ACT_IDS.end, 'End conversation', 'end', {
      baseWeight: 6,
      endsConversation: true,
    }),
  ]
}

const PASTA_LINES: Partial<DialogueLine>[] = [
  {
    dialogueActId: ACT_IDS.joke,
    intent: 'joke',
    text: 'I tried making pasta yesterday. Somehow I managed to burn the water.',
    topics: ['cooking', 'food'],
    tones: ['humorous', 'self_deprecating'],
    emotionalContext: ['happy', 'playful'],
    socialContext: ['casual', 'friends'],
    tags: ['cooking', 'food', 'humor'],
    enabled: true,
  },
  {
    dialogueActId: ACT_IDS.respond,
    intent: 'respond',
    respondsToIntent: 'joke',
    text: "I didn't know that was physically possible.",
    topics: ['cooking', 'food'],
    tones: ['dry', 'amused'],
    emotionalContext: ['playful'],
    socialContext: ['casual', 'friends'],
    tags: ['cooking', 'humor'],
    enabled: true,
  },
  {
    dialogueActId: ACT_IDS.joke,
    intent: 'joke',
    text: "Neither did I. I'm beginning to think my kitchen has something against me.",
    topics: ['cooking', 'food'],
    tones: ['humorous', 'self_deprecating'],
    tags: ['cooking'],
    enabled: true,
  },
  {
    dialogueActId: ACT_IDS.respond,
    intent: 'respond',
    respondsToIntent: 'joke',
    text: "Maybe it's just trying to protect itself.",
    topics: ['cooking'],
    tones: ['witty', 'warm'],
    tags: ['humor'],
    enabled: true,
  },
]

function lineVariant(
  base: Partial<DialogueLine> & Pick<DialogueLine, 'dialogueActId' | 'text' | 'enabled'>,
  i: number,
  textFn: (n: number) => string,
): DialogueLine {
  return {
    emotionalContext: [],
    socialContext: [],
    topics: [],
    tones: [],
    tags: [],
    ...base,
    id: `line_${base.dialogueActId}_${base.intent ?? 'x'}_${i}`,
    text: textFn(i),
    sortOrder: i,
  }
}

export function buildStarterDialogueLines(): DialogueLine[] {
  const lines: DialogueLine[] = []
  let order = 0

  for (const [i, p] of PASTA_LINES.entries()) {
    lines.push({
      emotionalContext: [],
      socialContext: [],
      topics: [],
      tones: [],
      tags: [],
      ...p,
      id: `line_pasta_${i}`,
      sortOrder: order++,
    } as DialogueLine)
  }

  const greetTexts = (n: number) =>
    [
      'Hey, {target_name}.',
      'Oh—hi, {target_name}.',
      'Hello, {target_name}! Good to see you.',
      "{target_name}! I've been hoping to chat.",
    ][n % 4]!
  lines.push(
    ...Array.from({ length: 12 }, (_, i) =>
      lineVariant(
        {
          dialogueActId: ACT_IDS.greet,
          intent: 'greet',
          text: '',
          topics: ['social'],
          tones: ['friendly'],
          socialContext: ['casual'],
          tags: ['greet', 'initiative'],
          enabled: true,
        },
        i,
        greetTexts,
      ),
    ),
  )

  const jokeTexts = (n: number) =>
    [
      'So I walked into a bar… and immediately forgot the punchline.',
      'My cooking is experimental. Even the smoke alarm applauds.',
      'I told my plants a joke. Only the cactus laughed.',
      'Why do programmers confuse Halloween and Christmas? Oct 31 = Dec 25.',
    ][n % 4]!
  for (let i = 0; i < 24; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.joke,
          intent: 'joke',
          text: '',
          topics: ['humor', 'daily_life'],
          tones: ['humorous'],
          emotionalContext: ['playful'],
          tags: ['playful'],
          enabled: true,
        },
        i,
        jokeTexts,
      ),
    )
  }

  const askTexts = (n: number) =>
    [
      'What got you into music?',
      'What have you been playing lately?',
      "Anything exciting happening this week?",
      'Do you have a comfort show you keep rewatching?',
    ][n % 4]!
  for (let i = 0; i < 24; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.ask,
          intent: 'ask',
          text: '',
          topics: ['music', 'life', 'media'],
          tones: ['curious'],
          tags: ['curious'],
          enabled: true,
        },
        i,
        askTexts,
      ),
    )
  }

  const expressTexts = (n: number) =>
    [
      "I really appreciate how you listen.",
      'You have great taste—you know that?',
      'That meant a lot, honestly.',
      "I'm glad we bumped into each other.",
    ][n % 4]!
  for (let i = 0; i < 20; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.express,
          intent: 'express',
          text: '',
          topics: ['social'],
          tones: ['warm'],
          tags: ['positive', 'social'],
          enabled: true,
        },
        i,
        expressTexts,
      ),
    )
  }

  const respondTexts = (n: number) =>
    [
      'Ha—that lands for me.',
      'I see what you mean.',
      'Fair point.',
      'Yeah, totally.',
      'Hmm. I had not thought of it that way.',
    ][n % 5]!
  for (let i = 0; i < 40; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.respond,
          intent: 'respond',
          text: '',
          topics: ['social'],
          tones: ['conversational'],
          respondsToIntent: ['joke', 'ask', 'inform', 'express'][i % 4],
          tags: ['reactive'],
          enabled: true,
        },
        i,
        respondTexts,
      ),
    )
  }

  const informTexts = (n: number) =>
    [
      "I've been learning guitar on and off for years.",
      'Mostly I listen to indie stuff while I work.',
      'I picked up cooking during lockdown—it stuck.',
      'I have been replaying the same RPG for months.',
    ][n % 4]!
  for (let i = 0; i < 20; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.inform,
          intent: 'inform',
          text: '',
          topics: ['music', 'games', 'cooking'],
          tones: ['matter_of_fact'],
          tags: ['sharing'],
          enabled: true,
        },
        i,
        informTexts,
      ),
    )
  }

  const agreeTexts = (n: number) =>
    ['Absolutely.', 'Same here.', 'Could not agree more.', 'Yeah, for sure.'][
      n % 4
    ]!
  for (let i = 0; i < 16; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.agree,
          intent: 'agree',
          text: '',
          topics: ['social'],
          tones: ['warm'],
          respondsToIntent: 'inform',
          tags: ['reactive'],
          enabled: true,
        },
        i,
        agreeTexts,
      ),
    )
  }

  const disagreeTexts = (n: number) =>
    [
      "I'm not sure I buy that.",
      'Hmm, I see it differently.',
      'Respectfully, no.',
      'That is not how I would put it.',
    ][n % 4]!
  for (let i = 0; i < 12; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.disagree,
          intent: 'disagree',
          text: '',
          topics: ['social'],
          tones: ['firm'],
          tags: ['reactive'],
          enabled: true,
        },
        i,
        disagreeTexts,
      ),
    )
  }

  const discloseTexts = (n: number) =>
    [
      'Honestly, I get nervous at parties.',
      'I have been burnt out lately, not gonna lie.',
      'I do not say this much, but I value this friendship.',
    ][n % 3]!
  for (let i = 0; i < 12; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.disclose,
          intent: 'disclose',
          text: '',
          topics: ['feelings'],
          tones: ['vulnerable'],
          tags: ['intimate'],
          enabled: true,
        },
        i,
        discloseTexts,
      ),
    )
  }

  const suggestTexts = (n: number) =>
    [
      'We should jam sometime.',
      'Want to grab coffee and keep talking?',
      'You should show me that playlist.',
    ][n % 3]!
  for (let i = 0; i < 12; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.suggest,
          intent: 'suggest',
          text: '',
          topics: ['music', 'social'],
          tones: ['hopeful'],
          tags: ['social'],
          enabled: true,
        },
        i,
        suggestTexts,
      ),
    )
  }

  const topicShift = (n: number) =>
    [
      'Anyway—different topic.',
      'Speaking of which—',
      'On another note,',
      'Can we pivot for a second?',
    ][n % 4]!
  for (let i = 0; i < 8; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.changeTopic,
          intent: 'change_topic',
          text: '',
          topics: ['social'],
          tones: ['neutral'],
          tags: ['transition'],
          enabled: true,
        },
        i,
        topicShift,
      ),
    )
  }

  const endTexts = (n: number) =>
    [
      'I should head out—talk soon?',
      'This was nice. Catch you later.',
      'I need to run, but thanks for chatting.',
    ][n % 3]!
  for (let i = 0; i < 6; i++) {
    lines.push(
      lineVariant(
        {
          dialogueActId: ACT_IDS.end,
          intent: 'end',
          text: '',
          topics: ['social'],
          tones: ['polite'],
          tags: ['closing'],
          enabled: true,
        },
        i,
        endTexts,
      ),
    )
  }

  lines.push({
    id: 'line_fallback_neutral',
    dialogueActId: ACT_IDS.respond,
    intent: 'respond',
    text: '…',
    topics: ['social'],
    tones: ['neutral'],
    emotionalContext: [],
    socialContext: [],
    tags: [],
    enabled: true,
    isFallback: true,
    sortOrder: 9999,
  })

  return lines
}

export function buildStarterV18Project(): Project {
  const t = new Date().toISOString()
  const identity = buildIdentityLibraries()
  return {
    id: 'project_starter',
    name: 'Starter Project',
    origin: 'starter',
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    settings: {
      moodThresholds: {},
      tierThresholds: { negativeMax: 34, neutralMax: 64, positiveMax: 84 },
      componentCaps: {
        actionBase: 15,
        preferenceMatch: 15,
        relevantSkill: 10,
        relationshipContext: 10,
        emotionalState: 10,
        traitRuleModifiers: 10,
        ruleModifiers: 10,
        memory: 6,
        randomVariance: 3,
        deliveryBonus: 12,
        riskPenalty: 15,
      },
      deterministicMode: false,
      scoringPerspective: 'target',
      relationshipDefaults: {
        affinity: 0,
        trust: 25,
        familiarity: 15,
        romance: 0,
        tension: 0,
        resentment: 0,
      },
      memoryDecayPerDay: 0.05,
      dialogueSourcePreference: 'authored',
      llm: {
        enabled: defaultLlmRepliesEnabled(),
        model: 'gemini-3.8-flash',
        temperature: 0.9,
        maxOutputTokens: 120,
        historyTurns: 8,
        styleNotes: '',
      },
    },
    categories: [
      {
        id: STARTER_IDS.catSocial,
        name: 'Social',
        description: 'Conversational patterns',
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.catPlayful,
        name: 'Playful',
        description: 'Humor and lightness',
        sortOrder: 1,
      },
    ],
    traits: [
      {
        id: STARTER_IDS.traitWitty,
        name: 'Witty',
        description: 'Quick with jokes.',
        categoryId: STARTER_IDS.catPlayful,
        defaultStrength: 3,
        modifiers: [
          {
            component: 'traitRuleModifiers',
            amount: 2,
            appliesToTags: ['humor', 'playful'],
          },
        ],
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.traitShy,
        name: 'Shy',
        description: 'Hesitant in social situations.',
        defaultStrength: 3,
        modifiers: [{ component: 'traitRuleModifiers', amount: -2, appliesToTags: [] }],
        enabled: true,
        sortOrder: 1,
      },
      {
        id: STARTER_IDS.traitWarm,
        name: 'Warm',
        description: 'Naturally friendly.',
        defaultStrength: 3,
        modifiers: [
          { component: 'emotionalState', amount: 1, appliesToTags: ['social'] },
        ],
        enabled: true,
        sortOrder: 2,
      },
    ],
    interests: [
      {
        id: STARTER_IDS.interestMusic,
        name: 'Music',
        tags: ['music'],
        enabled: true,
        sortOrder: 0,
        description: '',
      },
      {
        id: STARTER_IDS.interestGames,
        name: 'Games',
        tags: ['games'],
        enabled: true,
        sortOrder: 1,
        description: '',
      },
    ],
    preferences: [
      {
        id: STARTER_IDS.prefHumour,
        name: 'Enjoys humour',
        enabled: true,
        sortOrder: 0,
        description: '',
        scaleMin: -3,
        scaleMax: 3,
      },
      {
        id: STARTER_IDS.prefDeepTalk,
        name: 'Deep conversation',
        enabled: true,
        sortOrder: 1,
        description: '',
        scaleMin: -3,
        scaleMax: 3,
      },
    ],
    skills: [
      {
        id: STARTER_IDS.skillHumour,
        name: 'Humour',
        applicableActionTags: ['humor', 'playful'],
        enabled: true,
        sortOrder: 0,
        description: '',
        scaleMin: 0,
        scaleMax: 5,
      },
      {
        id: STARTER_IDS.skillEmpathy,
        name: 'Empathy',
        applicableActionTags: ['social', 'intimate'],
        enabled: true,
        sortOrder: 1,
        description: '',
        scaleMin: 0,
        scaleMax: 5,
      },
    ],
    skillCategories: buildDefaultSkillCategories(),
    feelingStats: buildDefaultFeelingStats(),
    relationshipProperties: [
      ...buildDefaultRelationshipProperties(),
      {
        id: 'romance',
        name: 'Romance',
        kind: 'bipolar',
        negativeLabel: 'None',
        positiveLabel: 'Romantic',
        defaultValue: 0,
        enabled: true,
        sortOrder: 10,
        builtin: false,
        description: '',
      },
      {
        id: 'tension',
        name: 'Tension',
        kind: 'bipolar',
        negativeLabel: 'Calm',
        positiveLabel: 'Tense',
        defaultValue: 0,
        enabled: true,
        sortOrder: 11,
        builtin: false,
        description: '',
      },
      {
        id: 'resentment',
        name: 'Resentment',
        kind: 'bipolar',
        negativeLabel: 'Forgiving',
        positiveLabel: 'Resentful',
        defaultValue: 0,
        enabled: true,
        sortOrder: 12,
        builtin: false,
        description: '',
      },
    ],
    ...identity,
    dialogueActs: buildStarterDialogueActs(),
    dialogueLines: buildStarterDialogueLines(),
    characters: [
      {
        id: STARTER_IDS.charAlex,
        name: 'Alex',
        ageBracketId: IDENTITY_IDS.ageAdult,
        genderId: IDENTITY_IDS.genderFemale,
        pronouns: 'she/her',
        sexualPreferenceIds: [
          IDENTITY_IDS.attractionMen,
          IDENTITY_IDS.attractionWomen,
        ],
        description: 'Casual, loves music and bad jokes.',
        traitAssignments: [
          { traitId: STARTER_IDS.traitWitty, strength: 4 },
          { traitId: STARTER_IDS.traitWarm, strength: 3 },
        ],
        interestValues: [
          { interestId: STARTER_IDS.interestMusic, value: 3 },
          { interestId: STARTER_IDS.interestGames, value: 1 },
        ],
        socialPreferenceValues: [
          { preferenceId: STARTER_IDS.prefHumour, value: 2 },
        ],
        skillLevels: [
          { skillId: STARTER_IDS.skillHumour, level: 4 },
          { skillId: STARTER_IDS.skillEmpathy, level: 2 },
        ],
        emotionalState: {
          mood: 25,
          happiness: 20,
          flirtiness: 5,
          anger: 0,
          anxiety: 5,
          playfulness: 35,
          energy: 75,
          socialBattery: 70,
        },
        status: 'active',
      },
      {
        id: STARTER_IDS.charSam,
        name: 'Sam',
        ageBracketId: IDENTITY_IDS.ageYoungAdult,
        genderId: IDENTITY_IDS.genderMale,
        pronouns: 'he/him',
        sexualPreferenceIds: [IDENTITY_IDS.attractionWomen],
        description: 'Dry humor, curious listener.',
        traitAssignments: [
          { traitId: STARTER_IDS.traitWitty, strength: 3 },
          { traitId: STARTER_IDS.traitShy, strength: 2 },
        ],
        interestValues: [
          { interestId: STARTER_IDS.interestMusic, value: 2 },
          { interestId: STARTER_IDS.interestGames, value: 2 },
        ],
        socialPreferenceValues: [
          { preferenceId: STARTER_IDS.prefHumour, value: 1 },
          { preferenceId: STARTER_IDS.prefDeepTalk, value: 2 },
        ],
        skillLevels: [
          { skillId: STARTER_IDS.skillHumour, level: 3 },
          { skillId: STARTER_IDS.skillEmpathy, level: 4 },
        ],
        emotionalState: {
          mood: 15,
          happiness: 10,
          flirtiness: 0,
          anger: 0,
          anxiety: 10,
          playfulness: 20,
          energy: 65,
          socialBattery: 60,
        },
        status: 'active',
      },
      {
        id: STARTER_IDS.charJordan,
        name: 'Jordan',
        ageBracketId: IDENTITY_IDS.ageAdult,
        genderId: IDENTITY_IDS.genderFemale,
        pronouns: 'she/her',
        sexualPreferenceIds: [
          IDENTITY_IDS.attractionWomen,
          IDENTITY_IDS.attractionMen,
        ],
        description: 'Warm extrovert.',
        traitAssignments: [{ traitId: STARTER_IDS.traitWarm, strength: 4 }],
        interestValues: [
          { interestId: STARTER_IDS.interestMusic, value: 2 },
        ],
        socialPreferenceValues: [],
        skillLevels: [{ skillId: STARTER_IDS.skillEmpathy, level: 3 }],
        emotionalState: {
          mood: 30,
          happiness: 25,
          flirtiness: 10,
          anger: 0,
          anxiety: 0,
          playfulness: 25,
          energy: 80,
          socialBattery: 85,
        },
        status: 'active',
      },
    ],
    relationships: [],
    memories: [],
    sessions: [],
    turns: [],
  }
}