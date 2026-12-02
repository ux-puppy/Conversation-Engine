import { z } from 'zod'
import { ConditionNodeSchema } from './conditions'
import {
  EffectResolutionSimpleSchema,
  InteractionSelectionResultSchema,
  OutcomeTierSchema,
  TurnDialogueResultSchema,
  TurnExecutionResultSchema,
  TurnReactionResultSchema,
  TurnResolutionResultSchema,
} from './turn'

export { OutcomeTierSchema }

export const RepetitionPolicySchema = z.enum([
  'none',
  'diminishing',
  'cooldown',
  'rule_only',
])

export const SessionRepetitionSchema = z.object({
  actCounts: z.record(z.string(), z.number()).default({}),
  lineCounts: z.record(z.string(), z.number()).default({}),
  topicCounts: z.record(z.string(), z.number()).default({}),
  lastReactionByAct: z.record(z.string(), z.string()).default({}),
})

export const DialogueActIntentSchema = z.string().min(1)

export const DialogueActMemoryCaptureSchema = z.object({
  eventType: z.string(),
  contentTemplate: z.string(),
  importance: z.number().min(0).max(10).default(5),
  sentiment: z.number().min(-3).max(3).default(0),
  tiers: z.array(OutcomeTierSchema).default(['very_positive']),
  owner: z.enum(['target', 'actor', 'both']).default('target'),
})

/** @deprecated v17 alias */
export const ActionMemoryCaptureSchema = DialogueActMemoryCaptureSchema

export const CategoryDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional().default(''),
  sortOrder: z.number().default(0),
})

export const TraitBehaviourRoleSchema = z.enum([
  'actor_delivery',
  'recipient_reception',
  'npc_action_preference',
  'reaction_expression',
])

export const TraitDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  categoryId: z.string().optional(),
  defaultStrength: z.number().min(0).max(5).default(3),
  modifiers: z
    .array(
      z.object({
        component: z.string(),
        amount: z.number(),
        appliesToTags: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  behaviourRoles: z.array(TraitBehaviourRoleSchema).optional(),
  strengthCurve: z.enum(['linear']).optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const InterestDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  categoryId: z.string().optional(),
  tags: z.array(z.string()).default([]),
  valence: z.enum(['like', 'dislike', 'neutral']).optional(),
  repetitionSensitivity: z.number().min(0).max(1).optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const PreferenceDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  categoryId: z.string().optional(),
  scaleMin: z.number().default(-3),
  scaleMax: z.number().default(3),
  requirementMode: z
    .enum(['modifier', 'hard_gate', 'soft_threshold'])
    .optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const SkillCategoryDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const SkillDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  /** Skill category from Definition Libraries → Skill categories. */
  categoryId: z.string().optional(),
  scaleMin: z.number().default(0),
  scaleMax: z.number().default(5),
  applicableActionTags: z.array(z.string()).optional(),
  deliveryMaxBonus: z.number().optional(),
  minEffectiveLevel: z.number().optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const FeelingStatKindSchema = z.enum(['bipolar', 'vital'])

export const FeelingStatDefinitionSchema = z.object({
  /** Field key on character.emotionalState, in effects, and in rule subjects. */
  id: z.string().min(1),
  name: z.string(),
  description: z.string().default(''),
  kind: FeelingStatKindSchema,
  negativeLabel: z.string().optional(),
  positiveLabel: z.string().optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  builtin: z.boolean().default(false),
  baselineValue: z.number().optional(),
  decayPolicy: z
    .enum(['none', 'flat_toward_baseline', 'percentage_toward_baseline'])
    .optional(),
  decayRatePerDay: z.number().optional(),
  decayGraceDays: z.number().optional(),
})

export const RelationshipPropertyKindSchema = FeelingStatKindSchema

export const RelationshipPropertyDefinitionSchema = z.object({
  /** Field key on directed relationships, effects (relationship_ab/ba), and rule subjects. */
  id: z.string().min(1),
  name: z.string(),
  description: z.string().default(''),
  kind: RelationshipPropertyKindSchema,
  negativeLabel: z.string().optional(),
  positiveLabel: z.string().optional(),
  defaultValue: z.number().default(0),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  builtin: z.boolean().default(false),
  decayPolicy: z
    .enum(['none', 'flat_toward_baseline', 'percentage_toward_baseline'])
    .optional(),
  decayRatePerDay: z.number().optional(),
  decayGraceDays: z.number().optional(),
})

export const EffectWhoSchema = z.enum([
  'actor',
  'target',
  'relationship_ab',
  'relationship_ba',
])

export const StateEffectSchema = z.object({
  who: EffectWhoSchema,
  field: z.string(),
  delta: z.number(),
  baseDelta: z.number().optional(),
  modifiersEnabled: z.boolean().optional(),
  reactionOutcome: z.string().optional(),
  outcomeTiers: z.array(OutcomeTierSchema).optional(),
})

export const IdentityOptionDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  /** Tag on actions and conditions (e.g. age_adult, gender_female). */
  conversationTag: z.string().min(1),
  /** For sexual-attraction options: which gender option IDs this counts as. */
  compatibleGenderIds: z.array(z.string()).optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const NarrativeEffectsSchema = z
  .object({
    topicInterestId: z.string().optional(),
    addSessionFlags: z.array(z.string()).default([]),
    removeSessionFlags: z.array(z.string()).default([]),
    addRelationshipFlags: z.array(z.string()).default([]),
    removeRelationshipFlags: z.array(z.string()).default([]),
  })
  .optional()

/** @deprecated alias */
export const ActionNarrativeSchema = NarrativeEffectsSchema

export const TopicParamSchema = z
  .object({
    source: z.literal('interest'),
    filterTags: z.array(z.string()).optional(),
  })
  .optional()

export const DialogueActDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Communicative intent slug: ask, inform, joke, respond, … */
  intent: DialogueActIntentSchema,
  description: z.string().default(''),
  categoryId: z.string().optional(),
  tags: z.array(z.string()).default([]),
  requiredSkillId: z.string().optional(),
  targetPreferenceId: z.string().optional(),
  minFamiliarity: z.number().min(0).max(100).optional(),
  eligibility: ConditionNodeSchema.default({
    type: 'group',
    op: 'AND',
    children: [],
  }),
  baseWeight: z.number().min(0).max(100).default(10),
  baseScore: z.number().min(-15).max(15).default(0),
  effects: z.array(StateEffectSchema).default([]),
  narrative: NarrativeEffectsSchema,
  topicParam: TopicParamSchema,
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  endsConversation: z.boolean().default(false),
  repetitionPolicy: RepetitionPolicySchema.optional(),
  repetitionCooldownTurns: z.number().min(0).optional(),
  memoryCapture: DialogueActMemoryCaptureSchema.optional(),
})

/** @deprecated v17 alias */
export const ActionDefinitionSchema = DialogueActDefinitionSchema

export const DialogueLineSchema = z.object({
  id: z.string(),
  text: z.string(),
  dialogueActId: z.string(),
  intent: DialogueActIntentSchema.optional(),
  topics: z.array(z.string()).default([]),
  tones: z.array(z.string()).default([]),
  emotionalContext: z.array(z.string()).default([]),
  socialContext: z.array(z.string()).default([]),
  outcomeTier: OutcomeTierSchema.optional(),
  conditions: ConditionNodeSchema.optional(),
  respondsToIntent: z.string().optional(),
  tags: z.array(z.string()).default([]),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  isFallback: z.boolean().optional(),
  reactionOutcome: z.string().optional(),
  cooldownKey: z.string().optional(),
  repetitionPolicy: RepetitionPolicySchema.optional(),
  minFamiliarity: z.number().min(0).max(100).optional(),
  lineEffectAdjustments: z.array(StateEffectSchema).optional(),
})

/** @deprecated v17 alias */
export const DialogueTemplateSchema = DialogueLineSchema

export const TraitAssignmentSchema = z.object({
  traitId: z.string(),
  strength: z.number().min(0).max(5),
})

export const InterestValueSchema = z.object({
  interestId: z.string(),
  value: z.number().min(-3).max(3),
})

export const PreferenceValueSchema = z.object({
  preferenceId: z.string(),
  value: z.number().min(-3).max(3),
})

export const SkillLevelSchema = z.object({
  skillId: z.string(),
  level: z.number().min(0).max(5),
})

export const EmotionalStateSchema = z.object({
  /** Overall feeling; used in scoring and display. */
  mood: z.number().min(-100).max(100).default(0),
  /** Sad (−) ↔ happy (+). */
  happiness: z.number().min(-100).max(100).default(0),
  /** Reserved (−) ↔ flirty (+). */
  flirtiness: z.number().min(-100).max(100).default(0),
  /** Calm (−) ↔ angry (+). */
  anger: z.number().min(-100).max(100).default(0),
  /** Calm (−) ↔ anxious (+). */
  anxiety: z.number().min(-100).max(100).default(0),
  /** Serious (−) ↔ playful (+). */
  playfulness: z.number().min(-100).max(100).default(0),
  energy: z.number().min(0).max(100).default(80),
  socialBattery: z.number().min(0).max(100).default(80),
}).catchall(z.number())

export const CharacterStatusSchema = z.enum(['active', 'archived'])

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** @deprecated migrated to ageBracketId */
  age: z.number().min(0).optional(),
  /** @deprecated enum slug; migrated to ageBracketId */
  ageBracket: z.string().optional(),
  ageBracketId: z.string().optional(),
  /** @deprecated enum; migrated to genderId */
  gender: z.string().optional(),
  genderId: z.string().optional(),
  pronouns: z.string().optional(),
  /** @deprecated enum slugs; migrated to sexualPreferenceIds */
  sexualPreferences: z.array(z.string()).optional(),
  sexualPreferenceIds: z.array(z.string()).optional(),
  description: z.string().default(''),
  avatarRef: z.string().optional(),
  traitAssignments: z.array(TraitAssignmentSchema).default([]),
  interestValues: z.array(InterestValueSchema).default([]),
  socialPreferenceValues: z.array(PreferenceValueSchema).default([]),
  skillLevels: z.array(SkillLevelSchema).default([]),
  emotionalState: EmotionalStateSchema.default({
    mood: 0,
    happiness: 0,
    flirtiness: 0,
    anger: 0,
    anxiety: 0,
    playfulness: 0,
    energy: 80,
    socialBattery: 80,
  }),
  resources: z.record(z.string(), z.number()).optional(),
  status: CharacterStatusSchema.default('active'),
})

export const RelationshipSchema = z
  .object({
    id: z.string(),
    sourceCharacterId: z.string(),
    targetCharacterId: z.string(),
    affinity: z.number().min(-100).max(100).default(0),
    trust: z.number().min(0).max(100).default(20),
    familiarity: z.number().min(0).max(100).default(10),
    narrativeFlags: z.array(z.string()).default([]),
  })
  .passthrough()

export const SessionNarrativeSchema = z.object({
  topicInterestId: z.string().optional(),
  currentTopic: z.string().optional(),
  flags: z.array(z.string()).default([]),
  recentIntentIds: z.array(z.string()).default([]),
  openQuestionIds: z.array(z.string()).default([]),
  lastSpeakerId: z.string().optional(),
  engagement: z.number().min(0).max(100).optional(),
  atmosphere: z.string().optional(),
  repetition: SessionRepetitionSchema.optional(),
})

export const TierThresholdsSchema = z.object({
  negativeMax: z.number().default(34),
  neutralMax: z.number().default(64),
  positiveMax: z.number().default(84),
})

export const ComponentCapsSchema = z.object({
  actionBase: z.number().default(15),
  preferenceMatch: z.number().default(15),
  relevantSkill: z.number().default(10),
  relationshipContext: z.number().default(10),
  emotionalState: z.number().default(10),
  traitRuleModifiers: z.number().default(10),
  ruleModifiers: z.number().default(10),
  memory: z.number().default(6),
  randomVariance: z.number().default(3),
  deliveryBonus: z.number().default(12),
  riskPenalty: z.number().default(15),
})

export const LlmSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  model: z.string().default('gemini-3.8-flash'),
  temperature: z.number().min(0).max(2).default(0.9),
  maxOutputTokens: z.number().default(256),
  historyTurns: z.number().min(0).max(30).default(8),
  styleNotes: z.string().default(''),
})

export const DialogueSourceSchema = z.enum(['template', 'llm', 'llm_pending'])

export const MoodThresholdsSchema = z
  .object({
    /** @deprecated warm greet removed in v18 */
    warmGreeting: z.number().min(-100).max(100).optional(),
  })
  .default({})

export const ProjectSettingsSchema = z.object({
  moodThresholds: MoodThresholdsSchema,
  dialogueSourcePreference: z
    .enum(['authored', 'llm_first'])
    .default('authored'),
  tierThresholds: TierThresholdsSchema.default({
    negativeMax: 34,
    neutralMax: 64,
    positiveMax: 84,
  }),
  componentCaps: ComponentCapsSchema.default({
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
  }),
  deterministicMode: z.boolean().default(false),
  scoringPerspective: z
    .enum(['target', 'actor', 'blend'])
    .default('target'),
  relationshipDefaults: z
    .object({
      affinity: z.number().default(0),
      trust: z.number().default(20),
      familiarity: z.number().default(10),
    })
    .catchall(z.number())
    .default({ affinity: 0, trust: 20, familiarity: 10 }),
  memoryDecayPerDay: z.number().min(0).max(1).default(0.05),
  llm: LlmSettingsSchema.default({
    enabled: false,
    model: 'gemini-3.8-flash',
    temperature: 0.9,
    maxOutputTokens: 256,
    historyTurns: 8,
    styleNotes: '',
  }),
})

export const MemoryRecordSchema = z.object({
  id: z.string(),
  ownerCharacterId: z.string(),
  relatedCharacterId: z.string().optional(),
  eventType: z.string(),
  content: z.string(),
  sentiment: z.number().min(-3).max(3).default(0),
  importance: z.number().min(0).max(10).default(5),
  baseImportance: z.number().min(0).max(10).default(5),
  createdAt: z.string(),
  decayConfig: z
    .object({
      enabled: z.boolean().default(true),
      ratePerDay: z.number().default(0.05),
    })
    .default({ enabled: true, ratePerDay: 0.05 }),
})

export const TurnPlannerSnapshotSchema = z.object({
  dialogueActId: z.string(),
  intent: z.string(),
  topicId: z.string().optional(),
  tone: z.string().optional(),
  decision: z.enum(['continue', 'changeTopic', 'end']).default('continue'),
  candidateLineIds: z.array(z.string()).default([]),
})

export const ConversationTurnSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  actorId: z.string(),
  targetId: z.string(),
  dialogueActId: z.string(),
  dialogueLineId: z.string().optional(),
  interpretedIntent: z.string().optional(),
  planner: TurnPlannerSnapshotSchema.optional(),
  /** @deprecated use dialogueActId */
  actionId: z.string().optional(),
  topicInterestId: z.string().optional(),
  /** @deprecated use execution.score */
  score: z.number(),
  /** @deprecated use execution.outcomeTier */
  outcomeTier: OutcomeTierSchema,
  /** @deprecated use dialogue */
  dialogueTemplateId: z.string().optional(),
  /** @deprecated use dialogue.rendered */
  renderedDialogue: z.string(),
  /** @deprecated use execution.breakdown */
  scoreBreakdown: z.array(
    z.object({
      component: z.string(),
      amount: z.number(),
      detail: z.string().optional(),
    }),
  ),
  stateChanges: z.array(
    z.object({
      who: z.string(),
      field: z.string(),
      before: z.number(),
      after: z.number(),
    }),
  ),
  timestamp: z.string(),
  dialogueSource: DialogueSourceSchema.optional(),
  templateDialogue: z.string().optional(),
  llmError: z.string().optional(),
  selection: InteractionSelectionResultSchema.optional(),
  execution: TurnExecutionResultSchema.optional(),
  reaction: TurnReactionResultSchema.optional(),
  resolution: TurnResolutionResultSchema.optional(),
  dialogue: TurnDialogueResultSchema.optional(),
  effectResolutions: z.array(EffectResolutionSimpleSchema).optional(),
})

export const ConversationSessionSchema = z.object({
  id: z.string(),
  participantIds: z.tuple([z.string(), z.string()]),
  initiatorId: z.string(),
  startedAt: z.string(),
  endedAt: z.string().optional(),
  turnIds: z.array(z.string()).default([]),
  status: z.enum(['active', 'ended']).default('active'),
  narrative: SessionNarrativeSchema.default(() => ({
    flags: [],
    recentIntentIds: [],
    openQuestionIds: [],
  })),
})

export const SCHEMA_VERSION = 18

export const ProjectOriginSchema = z.enum([
  'starter',
  'custom',
  'master',
  'master_lite',
  'library_v3',
])

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  origin: ProjectOriginSchema.default('custom'),
  schemaVersion: z.number().default(SCHEMA_VERSION),
  settings: ProjectSettingsSchema,
  categories: z.array(CategoryDefinitionSchema).default([]),
  traits: z.array(TraitDefinitionSchema).default([]),
  interests: z.array(InterestDefinitionSchema).default([]),
  preferences: z.array(PreferenceDefinitionSchema).default([]),
  skills: z.array(SkillDefinitionSchema).default([]),
  skillCategories: z.array(SkillCategoryDefinitionSchema).default([]),
  feelingStats: z.array(FeelingStatDefinitionSchema).default([]),
  relationshipProperties: z
    .array(RelationshipPropertyDefinitionSchema)
    .default([]),
  ageBrackets: z.array(IdentityOptionDefinitionSchema).default([]),
  genders: z.array(IdentityOptionDefinitionSchema).default([]),
  sexualAttractions: z.array(IdentityOptionDefinitionSchema).default([]),
  dialogueActs: z.array(DialogueActDefinitionSchema).default([]),
  dialogueLines: z.array(DialogueLineSchema).default([]),
  /** @deprecated v17 */
  actions: z.array(ActionDefinitionSchema).default([]).optional(),
  /** @deprecated v17 */
  dialogueTemplates: z.array(DialogueTemplateSchema).default([]).optional(),
  characters: z.array(CharacterSchema).default([]),
  relationships: z.array(RelationshipSchema).default([]),
  memories: z.array(MemoryRecordSchema).default([]),
  sessions: z.array(ConversationSessionSchema).default([]),
  turns: z.array(ConversationTurnSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type Project = z.infer<typeof ProjectSchema>
export type Character = z.infer<typeof CharacterSchema>
export type EmotionalState = z.infer<typeof EmotionalStateSchema>
export type IdentityOptionDefinition = z.infer<
  typeof IdentityOptionDefinitionSchema
>
export type TraitDefinition = z.infer<typeof TraitDefinitionSchema>
export type FeelingStatDefinition = z.infer<typeof FeelingStatDefinitionSchema>
export type RelationshipPropertyDefinition = z.infer<
  typeof RelationshipPropertyDefinitionSchema
>
export type SkillCategoryDefinition = z.infer<
  typeof SkillCategoryDefinitionSchema
>
export type DialogueActDefinition = z.infer<typeof DialogueActDefinitionSchema>
/** @deprecated v17 alias */
export type ActionDefinition = DialogueActDefinition
export type DialogueLine = z.infer<typeof DialogueLineSchema>
/** @deprecated v17 alias */
export type DialogueTemplate = DialogueLine
export type SessionNarrative = z.infer<typeof SessionNarrativeSchema>
export type Relationship = z.infer<typeof RelationshipSchema>
export type ConversationSession = z.infer<typeof ConversationSessionSchema>
export type ConversationTurn = z.infer<typeof ConversationTurnSchema>
export type OutcomeTier = z.infer<typeof OutcomeTierSchema>
export type MemoryRecord = z.infer<typeof MemoryRecordSchema>
export type LlmSettings = z.infer<typeof LlmSettingsSchema>
export type DialogueSource = z.infer<typeof DialogueSourceSchema>
export type StateEffect = z.infer<typeof StateEffectSchema>