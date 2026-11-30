import { STARTER_IDS } from './starterIds'
import type { Project } from '../schema/entities'
import { SCHEMA_VERSION } from '../schema/entities'
import { mergeDialoguePopulation } from '../dialogue/populateBranches'
import { enrichStarterActionsForReplies } from './starterConversationTags'
import { narrativeEffects } from '../lib/narrativeHelpers'
import { defaultLlmRepliesEnabled } from './llmEnabledPreference'
import { buildIdentityLibraries } from './masterLibrary/buildIdentityLibraries'
import { buildDefaultFeelingStats } from './buildDefaultFeelingStats'
import { buildDefaultRelationshipProperties } from './buildDefaultRelationshipProperties'
import {
  SKILL_CATEGORY_IDS,
  buildDefaultSkillCategories,
} from './masterLibrary/buildSkillCategories'

const now = () => new Date().toISOString()

export { STARTER_IDS } from './starterIds'

export function createStarterProject(): Project {
  const t = now()
  const base: Project = {
    id: 'project_starter',
    name: 'Starter Project',
    origin: 'starter' as const,
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    settings: {
      moodThresholds: { warmGreeting: 15 },
      tierThresholds: {
        negativeMax: 34,
        neutralMax: 64,
        positiveMax: 84,
      },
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
      relationshipDefaults: { affinity: 0, trust: 25, familiarity: 15 },
      memoryDecayPerDay: 0.05,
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
        description: 'Everyday social actions',
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.catPlayful,
        name: 'Playful',
        description: 'Light-hearted interactions',
        sortOrder: 1,
      },
    ],
    traits: [
      {
        id: STARTER_IDS.traitWitty,
        name: 'Witty',
        description: 'Quick with jokes and wordplay.',
        categoryId: STARTER_IDS.catPlayful,
        defaultStrength: 3,
        modifiers: [
          {
            component: 'traitRuleModifiers',
            amount: 2,
            appliesToTags: ['playful'],
          },
        ],
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.traitShy,
        name: 'Shy',
        description: 'Hesitant in new social situations.',
        defaultStrength: 3,
        modifiers: [
          {
            component: 'traitRuleModifiers',
            amount: -2,
            appliesToTags: [],
          },
        ],
        enabled: true,
        sortOrder: 1,
      },
      {
        id: STARTER_IDS.traitWarm,
        name: 'Warm',
        description: 'Naturally friendly and open.',
        defaultStrength: 3,
        modifiers: [
          {
            component: 'emotionalState',
            amount: 1,
            appliesToTags: ['social'],
          },
        ],
        enabled: true,
        sortOrder: 2,
      },
      {
        id: 'trait_curious',
        name: 'Curious',
        description: 'Loves learning about others.',
        defaultStrength: 3,
        modifiers: [
          {
            component: 'traitRuleModifiers',
            amount: 1,
            appliesToTags: ['initiative'],
          },
        ],
        enabled: true,
        sortOrder: 3,
      },
      {
        id: 'trait_blunt',
        name: 'Blunt',
        description: 'Speaks directly, sometimes harshly.',
        defaultStrength: 3,
        modifiers: [
          {
            component: 'traitRuleModifiers',
            amount: -1,
            appliesToTags: [],
          },
        ],
        enabled: true,
        sortOrder: 4,
      },
      {
        id: 'trait_romantic',
        name: 'Romantic',
        description: 'Enjoys flirtation and affection.',
        defaultStrength: 3,
        modifiers: [],
        enabled: true,
        sortOrder: 5,
      },
      {
        id: 'trait_anxious',
        name: 'Anxious',
        description: 'Worries about social missteps.',
        defaultStrength: 3,
        modifiers: [
          {
            component: 'emotionalState',
            amount: -2,
            appliesToTags: [],
          },
        ],
        enabled: true,
        sortOrder: 6,
      },
      {
        id: 'trait_patient',
        name: 'Patient',
        description: 'Gives others time to open up.',
        defaultStrength: 3,
        modifiers: [],
        enabled: true,
        sortOrder: 7,
      },
    ],
    interests: [
      {
        id: STARTER_IDS.interestMusic,
        name: 'Music',
        description: 'Bands, concerts, playlists.',
        tags: ['music', 'creative'],
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.interestGames,
        name: 'Video games',
        description: 'Co-op and story games.',
        tags: ['games', 'playful'],
        enabled: true,
        sortOrder: 1,
      },
      {
        id: 'interest_cooking',
        name: 'Cooking',
        tags: ['food'],
        enabled: true,
        sortOrder: 2,
        description: 'Recipes, restaurants, and kitchen experiments.',
      },
      {
        id: 'interest_sports',
        name: 'Sports',
        tags: ['active'],
        enabled: true,
        sortOrder: 3,
        description: 'Games, teams, and staying active.',
      },
      {
        id: 'interest_books',
        name: 'Books',
        tags: ['deep'],
        enabled: true,
        sortOrder: 4,
        description: 'Fiction, essays, and long reads.',
      },
      {
        id: 'interest_travel',
        name: 'Travel',
        tags: ['adventure'],
        enabled: true,
        sortOrder: 5,
        description: 'Places to go and stories from the road.',
      },
      {
        id: 'interest_art',
        name: 'Art',
        tags: ['creative'],
        enabled: true,
        sortOrder: 6,
        description: 'Galleries, making things, and design.',
      },
      {
        id: 'interest_tech',
        name: 'Technology',
        tags: ['deep'],
        enabled: true,
        sortOrder: 7,
        description: 'Gadgets, code, and what is next.',
      },
    ],
    preferences: [
      {
        id: STARTER_IDS.prefHumour,
        name: 'Enjoys humour',
        description: 'Likes jokes and playful banter.',
        scaleMin: -3,
        scaleMax: 3,
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.prefDeepTalk,
        name: 'Deep conversations',
        description: 'Prefers meaningful topics.',
        scaleMin: -3,
        scaleMax: 3,
        enabled: true,
        sortOrder: 1,
      },
      { id: 'pref_smalltalk', name: 'Small talk', description: 'Comfortable with light chat.', scaleMin: -3, scaleMax: 3, enabled: true, sortOrder: 2 },
      { id: 'pref_flirting', name: 'Flirting', description: 'Open to romantic signals.', scaleMin: -3, scaleMax: 3, enabled: true, sortOrder: 3 },
      { id: 'pref_directness', name: 'Directness', description: 'Appreciates honesty even when blunt.', scaleMin: -3, scaleMax: 3, enabled: true, sortOrder: 4 },
    ],
    feelingStats: buildDefaultFeelingStats(),
    relationshipProperties: buildDefaultRelationshipProperties(),
    skillCategories: buildDefaultSkillCategories(),
    skills: [
      {
        id: STARTER_IDS.skillHumour,
        name: 'Humour',
        description: 'Delivery of jokes.',
        categoryId: SKILL_CATEGORY_IDS.social,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.skillEmpathy,
        name: 'Empathy',
        description: 'Reading emotions.',
        categoryId: SKILL_CATEGORY_IDS.emotional,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 1,
      },
      {
        id: 'skill_charisma',
        name: 'Charisma',
        description: 'General social charm.',
        categoryId: SKILL_CATEGORY_IDS.social,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 2,
      },
      {
        id: 'skill_listening',
        name: 'Listening',
        description: 'Active listening.',
        categoryId: SKILL_CATEGORY_IDS.communication,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 3,
      },
      {
        id: 'skill_debate',
        name: 'Debate',
        description: 'Arguing a point.',
        categoryId: SKILL_CATEGORY_IDS.mind,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 4,
      },
      {
        id: 'skill_storytelling',
        name: 'Storytelling',
        description: 'Engaging narratives.',
        categoryId: SKILL_CATEGORY_IDS.communication,
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: 5,
      },
    ],
    ...buildIdentityLibraries(),
    actions: enrichStarterActionsForReplies([
      {
        id: STARTER_IDS.actionGreetFlat,
        name: 'Greet (flat)',
        description: 'A muted hello when you are not feeling up to warmth.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['social', 'initiative', 'starting', 'greet', 'greet_flat'],
        baseScore: 2,
        effects: [
          { who: 'target', field: 'mood', delta: -2 },
          { who: 'target', field: 'happiness', delta: -3 },
          { who: 'actor', field: 'mood', delta: -1 },
          { who: 'relationship_ab', field: 'familiarity', delta: 1 },
        ],
        enabled: true,
        sortOrder: 0,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionGreetWarm,
        name: 'Greet warmly',
        description: 'A bright hello (requires decent mood).',
        categoryId: STARTER_IDS.catSocial,
        tags: ['social', 'initiative', 'starting', 'greet', 'greet_warm'],
        baseScore: 6,
        effects: [
          { who: 'target', field: 'mood', delta: 4 },
          { who: 'target', field: 'happiness', delta: 5 },
          { who: 'actor', field: 'mood', delta: 2 },
          { who: 'actor', field: 'happiness', delta: 3 },
          { who: 'relationship_ab', field: 'familiarity', delta: 4 },
        ],
        enabled: true,
        sortOrder: 0.5,
        eligibility: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'mood',
              comparator: 'gte',
              value: 15,
            },
          ],
        },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionTalkAbout,
        name: 'Talk about…',
        description: 'Pick an interest and set the conversation topic.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['deep', 'initiative'],
        baseScore: 3,
        topicParam: { source: 'interest' },
        effects: [
          { who: 'relationship_ab', field: 'familiarity', delta: 2 },
        ],
        narrative: narrativeEffects({}),
        enabled: true,
        sortOrder: 1,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionAskInterests,
        name: 'Ask about interests',
        description: 'Invite them to share hobbies.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['deep', 'music', 'games', 'initiative'],
        baseScore: 3,
        effects: [
          { who: 'relationship_ab', field: 'trust', delta: 2 },
          { who: 'relationship_ab', field: 'familiarity', delta: 4 },
        ],
        enabled: true,
        sortOrder: 2,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionCompliment,
        name: 'Compliment',
        description: 'Offer sincere praise.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['social', 'reactive'],
        baseScore: 5,
        effects: [
          { who: 'target', field: 'mood', delta: 5 },
          { who: 'relationship_ab', field: 'affinity', delta: 4 },
        ],
        enabled: true,
        sortOrder: 2,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionJoke,
        name: 'Tell a joke',
        description: 'Attempt humour.',
        categoryId: STARTER_IDS.catPlayful,
        tags: ['playful', 'games', 'reactive'],
        requiredSkillId: STARTER_IDS.skillHumour,
        targetPreferenceId: STARTER_IDS.prefHumour,
        baseScore: 0,
        effects: [
          { who: 'target', field: 'mood', delta: 3 },
          { who: 'actor', field: 'mood', delta: 1 },
          { who: 'relationship_ab', field: 'affinity', delta: 2 },
        ],
        enabled: true,
        sortOrder: 3,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionShareFeeling,
        name: 'Share a feeling',
        description: 'Open up emotionally.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['deep', 'reactive'],
        baseScore: 2,
        minFamiliarity: 25,
        effects: [
          { who: 'relationship_ab', field: 'trust', delta: 5 },
          { who: 'actor', field: 'socialBattery', delta: -5 },
        ],
        enabled: true,
        sortOrder: 4,
        eligibility: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'familiarity',
              comparator: 'gte',
              value: 25,
            },
          ],
        },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionDisagree,
        name: 'Disagree',
        description: 'Challenge their view.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['deep', 'reactive'],
        baseScore: -4,
        effects: [
          { who: 'target', field: 'mood', delta: -3 },
          { who: 'target', field: 'anger', delta: 6 },
          { who: 'actor', field: 'anger', delta: 3 },
          { who: 'relationship_ab', field: 'affinity', delta: -2 },
        ],
        enabled: true,
        sortOrder: 5,
        eligibility: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'familiarity',
              comparator: 'gte',
              value: 10,
            },
          ],
        },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionFlirt,
        name: 'Flirt',
        description: 'Light romantic signal.',
        categoryId: STARTER_IDS.catPlayful,
        tags: ['playful', 'reactive'],
        targetPreferenceId: 'pref_flirting',
        minFamiliarity: 20,
        baseScore: 4,
        effects: [
          { who: 'relationship_ab', field: 'affinity', delta: 5 },
          { who: 'target', field: 'mood', delta: 2 },
          { who: 'actor', field: 'flirtiness', delta: 4 },
          { who: 'target', field: 'flirtiness', delta: 3 },
        ],
        enabled: true,
        sortOrder: 6,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionTalkInstruments,
        name: 'Talk instruments',
        description: 'Swap stories about what you play.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['music', 'deep', 'reactive'],
        baseScore: 4,
        effects: [
          { who: 'relationship_ab', field: 'familiarity', delta: 3 },
        ],
        narrative: narrativeEffects({
          topicInterestId: STARTER_IDS.interestMusic,
          addSessionFlags: [STARTER_IDS.nflagMusicThread],
        }),
        enabled: true,
        sortOrder: 7,
        eligibility: { type: 'group', op: 'AND', children: [] },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionAskPiece,
        name: 'Ask about their piece',
        description: 'What are they working on?',
        categoryId: STARTER_IDS.catSocial,
        tags: ['music', 'deep', 'reactive'],
        baseScore: 3,
        effects: [{ who: 'relationship_ab', field: 'trust', delta: 2 }],
        enabled: true,
        sortOrder: 8,
        eligibility: {
          type: 'group',
          op: 'OR',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'topicInterest',
              refId: STARTER_IDS.interestMusic,
              comparator: 'eq',
              value: STARTER_IDS.interestMusic,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'sessionFlag',
              refId: STARTER_IDS.nflagMusicThread,
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'relationshipFlag',
              refId: STARTER_IDS.nflagMusicBond,
              comparator: 'has',
              value: true,
            },
          ],
        },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionProposeCollab,
        name: 'Propose collaborate on a piece',
        description: 'Suggest writing or arranging together.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['music', 'deep', 'reactive'],
        baseScore: 5,
        minFamiliarity: 15,
        effects: [
          { who: 'relationship_ab', field: 'trust', delta: 4 },
          { who: 'relationship_ab', field: 'affinity', delta: 5 },
          { who: 'target', field: 'mood', delta: 4 },
        ],
        narrative: narrativeEffects({
          topicInterestId: STARTER_IDS.interestMusic,
          addSessionFlags: [STARTER_IDS.nflagCollabActive],
          addRelationshipFlags: [STARTER_IDS.nflagMusicBond],
        }),
        enabled: true,
        sortOrder: 9,
        eligibility: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'group',
              op: 'OR',
              children: [
                {
                  type: 'leaf',
                  who: 'actor',
                  subject: 'relationshipFlag',
                  refId: STARTER_IDS.nflagMusicBond,
                  comparator: 'has',
                  value: true,
                },
                {
                  type: 'group',
                  op: 'AND',
                  children: [
                    {
                      type: 'leaf',
                      who: 'actor',
                      subject: 'sessionAction',
                      refId: STARTER_IDS.actionTalkInstruments,
                      comparator: 'has',
                      value: true,
                    },
                    {
                      type: 'leaf',
                      who: 'actor',
                      subject: 'trust',
                      comparator: 'gte',
                      value: 35,
                    },
                  ],
                },
              ],
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'sessionFlag',
              refId: STARTER_IDS.nflagCollabActive,
              comparator: 'notHas',
              value: true,
            },
          ],
        },
        endsConversation: false,
      },
      {
        id: STARTER_IDS.actionEnd,
        name: 'End conversation',
        description: 'Politely wrap up.',
        categoryId: STARTER_IDS.catSocial,
        tags: [],
        baseScore: 0,
        effects: [],
        enabled: true,
        sortOrder: 10,
        endsConversation: true,
        eligibility: { type: 'group', op: 'AND', children: [] },
      },
    ]),
    dialogueTemplates: buildStarterDialogue(),
    characters: [
      {
        id: STARTER_IDS.charAlex,
        name: 'Alex',
        age: 28,
        gender: 'Non-binary',
        pronouns: 'they/them',
        description: 'Outgoing barista who loves music.',
        traitAssignments: [
          { traitId: STARTER_IDS.traitWitty, strength: 4 },
          { traitId: STARTER_IDS.traitWarm, strength: 3 },
        ],
        interestValues: [
          { interestId: STARTER_IDS.interestMusic, value: 3 },
          { interestId: STARTER_IDS.interestGames, value: 1 },
        ],
        socialPreferenceValues: [
          { preferenceId: STARTER_IDS.prefHumour, value: 3 },
          { preferenceId: STARTER_IDS.prefDeepTalk, value: 1 },
          { preferenceId: 'pref_flirting', value: 0 },
        ],
        skillLevels: [
          { skillId: STARTER_IDS.skillHumour, level: 4 },
          { skillId: STARTER_IDS.skillEmpathy, level: 3 },
          { skillId: 'skill_charisma', level: 4 },
        ],
        emotionalState: {
          mood: 15,
          happiness: 25,
          flirtiness: 10,
          anger: -5,
          anxiety: -8,
          playfulness: 20,
          energy: 85,
          socialBattery: 90,
        },
        status: 'active',
      },
      {
        id: STARTER_IDS.charJordan,
        name: 'Jordan',
        age: 24,
        gender: 'Woman',
        pronouns: 'she/her',
        description: 'Quiet librarian, deep thinker.',
        traitAssignments: [
          { traitId: STARTER_IDS.traitShy, strength: 4 },
          { traitId: 'trait_curious', strength: 3 },
        ],
        interestValues: [
          { interestId: 'interest_books', value: 3 },
          { interestId: STARTER_IDS.interestMusic, value: 2 },
        ],
        socialPreferenceValues: [
          { preferenceId: STARTER_IDS.prefHumour, value: -1 },
          { preferenceId: STARTER_IDS.prefDeepTalk, value: 3 },
          { preferenceId: 'pref_smalltalk', value: -2 },
        ],
        skillLevels: [
          { skillId: 'skill_listening', level: 5 },
          { skillId: STARTER_IDS.skillEmpathy, level: 4 },
        ],
        emotionalState: {
          mood: 0,
          happiness: -5,
          flirtiness: -15,
          anger: 0,
          anxiety: 12,
          playfulness: -10,
          energy: 60,
          socialBattery: 50,
        },
        status: 'active',
      },
      {
        id: STARTER_IDS.charSam,
        name: 'Sam',
        age: 31,
        gender: 'Man',
        pronouns: 'he/him',
        description: 'Game dev with a playful streak.',
        traitAssignments: [
          { traitId: 'trait_romantic', strength: 2 },
          { traitId: STARTER_IDS.traitWitty, strength: 3 },
        ],
        interestValues: [
          { interestId: STARTER_IDS.interestGames, value: 3 },
          { interestId: 'interest_tech', value: 2 },
        ],
        socialPreferenceValues: [
          { preferenceId: STARTER_IDS.prefHumour, value: 2 },
          { preferenceId: 'pref_flirting', value: 2 },
        ],
        skillLevels: [
          { skillId: STARTER_IDS.skillHumour, level: 3 },
          { skillId: 'skill_storytelling', level: 4 },
        ],
        emotionalState: {
          mood: 10,
          happiness: 8,
          flirtiness: 5,
          anger: 15,
          anxiety: 5,
          playfulness: 12,
          energy: 75,
          socialBattery: 70,
        },
        status: 'active',
      },
    ],
    relationships: [
      {
        id: 'rel_alex_jordan',
        sourceCharacterId: STARTER_IDS.charAlex,
        targetCharacterId: STARTER_IDS.charJordan,
        affinity: 10,
        trust: 30,
        familiarity: 25,
        narrativeFlags: [STARTER_IDS.nflagMusicBond],
      },
      {
        id: 'rel_jordan_alex',
        sourceCharacterId: STARTER_IDS.charJordan,
        targetCharacterId: STARTER_IDS.charAlex,
        affinity: 5,
        trust: 25,
        familiarity: 25,
        narrativeFlags: [],
      },
      {
        id: 'rel_alex_sam',
        sourceCharacterId: STARTER_IDS.charAlex,
        targetCharacterId: STARTER_IDS.charSam,
        affinity: 15,
        trust: 35,
        familiarity: 20,
        narrativeFlags: [],
      },
      {
        id: 'rel_sam_alex',
        sourceCharacterId: STARTER_IDS.charSam,
        targetCharacterId: STARTER_IDS.charAlex,
        affinity: 12,
        trust: 30,
        familiarity: 20,
        narrativeFlags: [],
      },
      {
        id: 'rel_jordan_sam',
        sourceCharacterId: STARTER_IDS.charJordan,
        targetCharacterId: STARTER_IDS.charSam,
        affinity: 0,
        trust: 20,
        familiarity: 10,
        narrativeFlags: [],
      },
      {
        id: 'rel_sam_jordan',
        sourceCharacterId: STARTER_IDS.charSam,
        targetCharacterId: STARTER_IDS.charJordan,
        affinity: 3,
        trust: 22,
        familiarity: 10,
        narrativeFlags: [],
      },
    ],
    memories: [],
    sessions: [],
    turns: [],
  }
  return mergeDialoguePopulation(base, {
    gaps: true,
    reactions: true,
    deep: true,
  })
}

export function buildStarterDialogue() {
  const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
  type Dt = import('../schema/entities').DialogueTemplate
  const out: Dt[] = []
  let sort = 0

  const perform: { id: string; lines: [string, string, string, string] }[] = [
    {
      id: STARTER_IDS.actionGreetFlat,
      lines: [
        '…Hey.',
        'Hi, {target_name}.',
        'Oh—hello.',
        'Hey. Uh—nice to see you, {target_name}.',
      ],
    },
    {
      id: STARTER_IDS.actionGreetWarm,
      lines: [
        'Oh—hello, {target_name}.',
        'Hey, {target_name}! Good to see you.',
        'Hi there, {target_name}. Lovely day, isn\'t it?',
        "{target_name}! I've been hoping to run into you.",
      ],
    },
    {
      id: STARTER_IDS.actionTalkAbout,
      lines: [
        'So… {topic}, huh?',
        'I have been thinking about {topic} lately.',
        'Can we dig into {topic} for a minute?',
        'Let us really get into {topic}—I am all ears.',
      ],
    },
    {
      id: STARTER_IDS.actionAskInterests,
      lines: [
        'So… anything on your mind lately?',
        'What have you been into lately?',
        "I'd love to hear about {topic}.",
        'We could talk for hours about that.',
      ],
    },
    {
      id: STARTER_IDS.actionCompliment,
      lines: [
        'You seem… fine, I suppose.',
        'You have a great energy today.',
        'I mean it—you really stand out.',
        'You absolutely made my day brighter.',
      ],
    },
    {
      id: STARTER_IDS.actionJoke,
      lines: [
        'Why did the programmer quit? No arrays!',
        'Okay—this one is deliberately bad.',
        'Okay, one more—promise it\'s better!',
        '{target_name}, you\'ll love this one about {topic}.',
      ],
    },
    {
      id: STARTER_IDS.actionShareFeeling,
      lines: [
        'Things have felt heavier than usual lately.',
        'Can I be honest with you for a second?',
        'I trust you enough to say this out loud.',
        'Talking to you makes the hard stuff feel lighter.',
      ],
    },
    {
      id: STARTER_IDS.actionDisagree,
      lines: [
        'I see it differently, actually.',
        "I don't think I agree with that.",
        'I hear you, but I still see it another way.',
        'We might be wrong together—that is still worth saying.',
      ],
    },
    {
      id: STARTER_IDS.actionFlirt,
      lines: [
        'Is it warm in here, or is it just you?',
        'You\'re easy to talk to, you know that?',
        'You\'re impossible not to smile at.',
        'Careful—I might start blushing.',
      ],
    },
    {
      id: STARTER_IDS.actionTalkInstruments,
      lines: [
        'Do you play anything? I mess with {topic} sometimes.',
        'I have been practicing {topic} a lot lately.',
        'What got you into {topic}?',
        'We could talk {topic} all day—I love this.',
      ],
    },
    {
      id: STARTER_IDS.actionAskPiece,
      lines: [
        'Are you working on anything in {topic} right now?',
        'What piece are you on at the moment?',
        'I would love to hear what you are building in {topic}.',
        'Tell me everything about this project in {topic}.',
      ],
    },
    {
      id: STARTER_IDS.actionProposeCollab,
      lines: [
        'Maybe we could mess around with something in {topic} together?',
        'Want to try arranging a piece together?',
        'I think we could make something great in {topic}—interested?',
        'Let us actually collaborate on a {topic} piece—what do you say?',
      ],
    },
    {
      id: STARTER_IDS.actionEnd,
      lines: [
        'Anyway—I should get going.',
        'I will let you go, but this was nice.',
        'Let us pick this up soon, {target_name}.',
        'Until next time—take care, {target_name}.',
      ],
    },
  ]

  for (const a of perform) {
    tiers.forEach((tier, i) => {
      out.push({
        id: `dlg_perf_${a.id}_${tier}`,
        text: a.lines[i],
        actionId: a.id,
        outcomeTier: tier,
        lineRole: 'perform',
        branchSlotId: `perf:${a.id}:${tier}:any:plain`,
        variantLabel: tier,
        tags: [],
        enabled: true,
        sortOrder: sort++,
        isFallback: false,
      })
    })
  }

  const respond: {
    to: string
    lines: [string, string, string, string]
  }[] = [
    {
      to: STARTER_IDS.actionGreetFlat,
      lines: [
        '…Yeah. Hi.',
        'Oh. Hey.',
        'Hi. You okay?',
        'Hey—rough day?',
      ],
    },
    {
      to: STARTER_IDS.actionGreetWarm,
      lines: [
        'Hi. I\'m a bit swamped right now.',
        'Oh—hello, {actor_name}.',
        'Good to see you too!',
        'Hey! I was just thinking about you.',
      ],
    },
    {
      to: STARTER_IDS.actionTalkAbout,
      lines: [
        'Oh—{topic}? Sure, I guess.',
        'Yeah, {topic} has been on my mind too.',
        'I would love to dig into {topic} with you.',
        'Finally—someone who wants to talk {topic} properly.',
      ],
    },
    {
      to: STARTER_IDS.actionAskInterests,
      lines: [
        'Not much, honestly.',
        "I've been into {topic} lately, I guess.",
        'Actually I\'m kind of excited about {topic}.',
        "We could talk about {topic} all day.",
      ],
    },
    {
      to: STARTER_IDS.actionCompliment,
      lines: [
        'Thanks… I guess.',
        "That's kind of you.",
        'That means a lot—thank you.',
        "You're going to make me blush.",
      ],
    },
    {
      to: STARTER_IDS.actionJoke,
      lines: [
        'That landed about as well as a lead balloon.',
        'Ha—okay, not bad.',
        'Alright, one more!',
        'You always crack me up, {target_name}.',
      ],
    },
    {
      to: STARTER_IDS.actionShareFeeling,
      lines: [
        'I… appreciate you telling me.',
        'I hear you. That sounds hard.',
        'Thank you for trusting me with that.',
        "Let's sit with that for a moment.",
      ],
    },
    {
      to: STARTER_IDS.actionDisagree,
      lines: [
        'That stings a little.',
        'Hmm. I see where you\'re coming from.',
        'Fair—I\'ll think about it.',
        'I respect you for being straight with me.',
      ],
    },
    {
      to: STARTER_IDS.actionFlirt,
      lines: [
        "Let's keep this friendly.",
        'Careful—you might make me blush.',
        "You're trouble, you know that?",
        "Stop—I'm grinning like an idiot.",
      ],
    },
    {
      to: STARTER_IDS.actionTalkInstruments,
      lines: [
        'Oh—yeah, a little. Nothing fancy.',
        'Mostly {topic}, when I have time.',
        'I would love to jam on {topic} sometime.',
        'You play too? That is awesome.',
      ],
    },
    {
      to: STARTER_IDS.actionAskPiece,
      lines: [
        'Just sketches, really.',
        'I have a half-finished thing in {topic}.',
        'Actually I am excited about this {topic} idea.',
        'I was hoping someone would ask—yes!',
      ],
    },
    {
      to: STARTER_IDS.actionProposeCollab,
      lines: [
        'That is a big ask—but maybe.',
        'I could try something small in {topic}.',
        'Yes—let us try a {topic} piece together.',
        'Absolutely. When do we start?',
      ],
    },
  ]

  for (const r of respond) {
    tiers.forEach((tier, i) => {
      out.push({
        id: `dlg_resp_${r.to}_${tier}`,
        text: r.lines[i],
        outcomeTier: tier,
        lineRole: 'respond',
        respondsToActionId: r.to,
        branchSlotId: `resp:${r.to}:any:${tier}:any:plain`,
        variantLabel: tier,
        tags: [],
        enabled: true,
        sortOrder: sort++,
        isFallback: false,
      })
    })
  }

  const paired: {
    npc: string
    player: string
    lines: [string, string, string, string]
  }[] = [
    {
      npc: STARTER_IDS.actionShareFeeling,
      player: STARTER_IDS.actionCompliment,
      lines: [
        'That is sweet of you to say… I was not sure how to take it.',
        'Thanks—that actually helps me open up a little.',
        'You saying that makes it easier to be honest with you.',
        'Hearing that from you means I can share something real.',
      ],
    },
    {
      npc: STARTER_IDS.actionAskPiece,
      player: STARTER_IDS.actionTalkInstruments,
      lines: [
        'Oh—you play too? I only have scraps of a piece.',
        'Yeah, I have been noodling on something in {topic}.',
        'Since you brought up {topic}—want to hear what I am working on?',
        'You and {topic}? Same—let me tell you about this piece.',
      ],
    },
    {
      npc: STARTER_IDS.actionProposeCollab,
      player: STARTER_IDS.actionAskPiece,
      lines: [
        'Collab is a lot—but your question got me thinking.',
        'If you are curious about my piece—maybe we could try something together.',
        'I was going to wait, but since you asked—want to collaborate on {topic}?',
        'Yes—your question is the push I needed. Let us collaborate.',
      ],
    },
    {
      npc: STARTER_IDS.actionJoke,
      player: STARTER_IDS.actionJoke,
      lines: [
        'Oof. Okay, mine is worse—ready?',
        'Trade you one bad joke for another.',
        'You started it—here is another one about {topic}.',
        'Joke for joke: you are on.',
      ],
    },
  ]
  for (const p of paired) {
    tiers.forEach((tier, i) => {
      out.push({
        id: `dlg_resp_pair_${p.npc}_${p.player}_${tier}`,
        text: p.lines[i],
        actionId: p.npc,
        outcomeTier: tier,
        lineRole: 'respond',
        respondsToActionId: p.player,
        tags: [],
        enabled: true,
        sortOrder: sort++,
        isFallback: false,
      })
    })
  }

  const shyJoke = {
    id: `dlg_resp_shy_joke_neutral`,
    text: 'I… did not know how to react to that joke.',
    actionId: STARTER_IDS.actionJoke,
    outcomeTier: 'neutral' as const,
    lineRole: 'respond' as const,
    respondsToActionId: STARTER_IDS.actionJoke,
    branchSlotId: `resp:${STARTER_IDS.actionJoke}:any:neutral:any:cond`,
    variantLabel: 'Shy (conditional branch)',
    conditions: {
      type: 'group' as const,
      op: 'AND' as const,
      children: [
        {
          type: 'leaf' as const,
          who: 'actor' as const,
          subject: 'trait' as const,
          refId: STARTER_IDS.traitShy,
          comparator: 'has' as const,
          value: true,
        },
      ],
    },
    tags: [] as string[],
    enabled: true,
    sortOrder: sort++,
    isFallback: false,
  }
  out.push(shyJoke)

  const genericRespond: [string, string, string, string] = [
    'Mm.',
    'I see.',
    'Fair enough.',
    'That lands well—thanks.',
  ]
  tiers.forEach((tier, i) => {
    out.push({
      id: `dlg_resp_generic_${tier}`,
      text: genericRespond[i]!,
      outcomeTier: tier,
      lineRole: 'respond',
      tags: [],
      enabled: true,
      sortOrder: sort++,
      isFallback: false,
    })
  })

  out.push({
    id: 'dlg_fallback_perform',
    text: '{target_name}, interesting…',
    lineRole: 'perform',
    tags: [],
    enabled: true,
    sortOrder: sort++,
    isFallback: true,
  })
  out.push({
    id: 'dlg_fallback_respond',
    text: 'Mm. I see.',
    lineRole: 'respond',
    tags: [],
    enabled: true,
    sortOrder: sort++,
    isFallback: true,
  })
  return out
}