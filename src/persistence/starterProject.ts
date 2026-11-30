import type { Project } from '../schema/entities'
import { SCHEMA_VERSION } from '../schema/entities'
import { memoryCapture, narrativeEffects } from '../lib/narrativeHelpers'

const now = () => new Date().toISOString()

/** Fixed IDs for starter content so docs and tests stay stable */
export const STARTER_IDS = {
  catSocial: 'cat_social',
  catPlayful: 'cat_playful',
  traitWitty: 'trait_witty',
  traitShy: 'trait_shy',
  traitWarm: 'trait_warm',
  skillHumour: 'skill_humour',
  skillEmpathy: 'skill_empathy',
  prefHumour: 'pref_humour',
  prefDeepTalk: 'pref_deep_talk',
  interestMusic: 'interest_music',
  interestGames: 'interest_games',
  actionGreet: 'action_greet',
  actionJoke: 'action_tell_joke',
  actionCompliment: 'action_compliment',
  actionAskInterests: 'action_ask_interests',
  actionShareFeeling: 'action_share_feeling',
  actionDisagree: 'action_disagree',
  actionFlirt: 'action_flirt',
  actionTalkInstruments: 'action_talk_instruments',
  actionAskPiece: 'action_ask_piece',
  actionProposeCollab: 'action_propose_collab',
  actionEnd: 'action_end',
  actionTalkAbout: 'action_talk_about',
  nflagMusicThread: 'nflag_music_thread',
  nflagMusicBond: 'nflag_music_bond',
  nflagCollabActive: 'nflag_collab_active',
  charAlex: 'char_alex',
  charJordan: 'char_jordan',
  charSam: 'char_sam',
} as const

export function createStarterProject(): Project {
  const t = now()
  return {
    id: 'project_starter',
    name: 'Starter Project',
    origin: 'starter' as const,
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    settings: {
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
      },
      deterministicMode: false,
      scoringPerspective: 'target',
      relationshipDefaults: { affinity: 0, trust: 25, familiarity: 15 },
      memoryDecayPerDay: 0.05,
      llm: {
        enabled: true,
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
    skills: [
      { id: STARTER_IDS.skillHumour, name: 'Humour', description: 'Delivery of jokes.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 0 },
      { id: STARTER_IDS.skillEmpathy, name: 'Empathy', description: 'Reading emotions.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 1 },
      { id: 'skill_charisma', name: 'Charisma', description: 'General social charm.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 2 },
      { id: 'skill_listening', name: 'Listening', description: 'Active listening.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 3 },
      { id: 'skill_debate', name: 'Debate', description: 'Arguing a point.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 4 },
      { id: 'skill_storytelling', name: 'Storytelling', description: 'Engaging narratives.', scaleMin: 0, scaleMax: 5, enabled: true, sortOrder: 5 },
    ],
    narrativeFlags: [
      {
        id: STARTER_IDS.nflagMusicThread,
        name: 'Music thread',
        description: 'This chat has touched on instruments.',
        enabled: true,
        sortOrder: 0,
      },
      {
        id: STARTER_IDS.nflagMusicBond,
        name: 'Music bond',
        description: 'They have bonded over music before.',
        enabled: true,
        sortOrder: 1,
      },
      {
        id: STARTER_IDS.nflagCollabActive,
        name: 'Collab active',
        description: 'Agreed to work on a piece together.',
        enabled: true,
        sortOrder: 2,
      },
    ],
    actions: [
      {
        id: STARTER_IDS.actionGreet,
        name: 'Greet',
        description: 'A friendly hello.',
        categoryId: STARTER_IDS.catSocial,
        tags: ['social', 'initiative'],
        baseScore: 5,
        effects: [
          { who: 'target', field: 'mood', delta: 2 },
          { who: 'relationship_ab', field: 'familiarity', delta: 3 },
        ],
        enabled: true,
        sortOrder: 0,
        eligibility: { type: 'group', op: 'AND', children: [] },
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
    ],
    rules: [
      {
        id: 'rule_shy_joke',
        name: 'Shy target dislikes jokes',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trait',
              refId: STARTER_IDS.traitShy,
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionJoke,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: -8 }],
        effects: [],
        priority: 10,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_warm_greet',
        name: 'Warm target likes greetings',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trait',
              refId: STARTER_IDS.traitWarm,
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionGreet,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: 4 }],
        effects: [{ who: 'target', field: 'mood', delta: 2 }],
        priority: 5,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_curious_ask',
        name: 'Curious target opens up when asked',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trait',
              refId: 'trait_curious',
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionAskInterests,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: 5 }],
        effects: [{ who: 'relationship_ab', field: 'trust', delta: 2 }],
        priority: 5,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_low_trust_share',
        name: 'Low trust dampens emotional openness',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trust',
              comparator: 'lt',
              value: 30,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionShareFeeling,
            },
          ],
        },
        scoreModifiers: [{ component: 'relationshipContext', amount: -6 }],
        effects: [],
        priority: 8,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_high_humour_skill',
        name: 'Skilled comedian on jokes',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'skill',
              refId: STARTER_IDS.skillHumour,
              comparator: 'gte',
              value: 4,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionJoke,
            },
          ],
        },
        scoreModifiers: [{ component: 'relevantSkill', amount: 5 }],
        effects: [],
        priority: 6,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_blunt_disagree',
        name: 'Blunt disagreement stings more',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'trait',
              refId: 'trait_blunt',
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionDisagree,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: -3 }],
        effects: [{ who: 'target', field: 'mood', delta: -2 }],
        priority: 7,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_romantic_flirt',
        name: 'Romantic target enjoys flirting',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trait',
              refId: 'trait_romantic',
              comparator: 'has',
              value: true,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionFlirt,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: 4 }],
        effects: [{ who: 'relationship_ab', field: 'affinity', delta: 3 }],
        priority: 6,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_tired_target',
        name: 'Tired target less receptive',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'energy',
              comparator: 'lt',
              value: 35,
            },
          ],
        },
        scoreModifiers: [{ component: 'emotionalState', amount: -4 }],
        effects: [],
        priority: 7,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_block_low_trust_share',
        name: 'Block sharing when trust is very low',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'trust',
              comparator: 'lt',
              value: 25,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionShareFeeling,
            },
          ],
        },
        scoreModifiers: [],
        effects: [],
        priority: 12,
        scope: 'eligibility',
        enabled: true,
      },
      {
        id: 'rule_block_early_flirt',
        name: 'Block flirt when barely acquainted',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'familiarity',
              comparator: 'lt',
              value: 15,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionFlirt,
            },
          ],
        },
        scoreModifiers: [],
        effects: [],
        priority: 11,
        scope: 'eligibility',
        enabled: true,
      },
      {
        id: 'rule_music_warm',
        name: 'Warm when the topic is music',
        conditions: {
          type: 'group',
          op: 'AND',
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
              who: 'target',
              subject: 'trait',
              refId: STARTER_IDS.traitWarm,
              comparator: 'has',
              value: true,
            },
          ],
        },
        scoreModifiers: [{ component: 'traitRuleModifiers', amount: 3 }],
        effects: [],
        priority: 5,
        scope: 'turn',
        enabled: true,
      },
      {
        id: 'rule_memory_music_collab',
        name: 'Remember agreeing to collaborate',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionProposeCollab,
            },
          ],
        },
        scoreModifiers: [],
        effects: [],
        priority: 2,
        scope: 'memory',
        enabled: true,
        memoryCapture: memoryCapture({
          eventType: 'music_bond',
          contentTemplate:
            '{target_name} and {actor_name} agreed to work on something around {topic}.',
          importance: 8,
          sentiment: 2,
        }),
      },
      {
        id: 'rule_memory_awkward',
        name: 'Remember awkward moments',
        conditions: { type: 'group', op: 'AND', children: [] },
        scoreModifiers: [],
        effects: [],
        priority: 1,
        scope: 'memory',
        enabled: true,
        memoryCapture: memoryCapture({
          eventType: 'awkward',
          contentTemplate:
            '{actor_name} said something that landed awkwardly with {target_name}.',
          importance: 6,
          sentiment: -2,
          tiers: ['negative'],
          owner: 'target',
        }),
      },
      {
        id: 'rule_block_tired_collab',
        name: 'Too tired to agree to collab',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'target',
              subject: 'energy',
              comparator: 'lt',
              value: 20,
            },
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'eq',
              value: STARTER_IDS.actionProposeCollab,
            },
          ],
        },
        scoreModifiers: [],
        effects: [],
        priority: 13,
        scope: 'eligibility',
        enabled: true,
      },
      {
        id: 'rule_memory_big_moment',
        name: 'Remember very positive moments',
        conditions: {
          type: 'group',
          op: 'AND',
          children: [
            {
              type: 'leaf',
              who: 'actor',
              subject: 'currentAction',
              comparator: 'neq',
              value: STARTER_IDS.actionEnd,
            },
          ],
        },
        scoreModifiers: [],
        effects: [],
        priority: 1,
        scope: 'memory',
        enabled: true,
        memoryCapture: memoryCapture({
          eventType: 'highlight',
          contentTemplate:
            '{actor_name} made a strong positive impression on {target_name}.',
          importance: 7,
          sentiment: 2,
        }),
      },
    ],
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
        emotionalState: { mood: 15, energy: 85, socialBattery: 90 },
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
        emotionalState: { mood: 0, energy: 60, socialBattery: 50 },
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
        emotionalState: { mood: 10, energy: 75, socialBattery: 70 },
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
}

export function buildStarterDialogue() {
  const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
  type Dt = import('../schema/entities').DialogueTemplate
  const out: Dt[] = []
  let sort = 0

  const perform: { id: string; lines: [string, string, string, string] }[] = [
    {
      id: STARTER_IDS.actionGreet,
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
      to: STARTER_IDS.actionGreet,
      lines: [
        'Hi. I\'m a bit swamped right now.',
        'Oh—hello, {target_name}.',
        'Good to see you too!',
        'Hey! I was just thinking about you.',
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