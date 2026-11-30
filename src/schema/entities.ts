import { z } from 'zod'
import { ConditionNodeSchema } from './conditions'

export const OutcomeTierSchema = z.enum([
  'negative',
  'neutral',
  'positive',
  'very_positive',
])

export const CategoryDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional().default(''),
  sortOrder: z.number().default(0),
})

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
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const InterestDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  categoryId: z.string().optional(),
  tags: z.array(z.string()).default([]),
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
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
})

export const SkillDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
  categoryId: z.string().optional(),
  scaleMin: z.number().default(0),
  scaleMax: z.number().default(5),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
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
})

export const ScoreModifierSchema = z.object({
  component: z.string(),
  amount: z.number(),
})

export const NarrativeFlagDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().default(''),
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

export const ActionDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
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
  baseScore: z.number().min(-15).max(15).default(0),
  effects: z.array(StateEffectSchema).default([]),
  narrative: NarrativeEffectsSchema,
  topicParam: TopicParamSchema,
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  endsConversation: z.boolean().default(false),
})

export const RuleScopeSchema = z.enum(['turn', 'memory', 'eligibility'])

export const RuleDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  conditions: ConditionNodeSchema,
  scoreModifiers: z.array(ScoreModifierSchema).default([]),
  effects: z.array(StateEffectSchema).default([]),
  narrativeEffects: NarrativeEffectsSchema,
  priority: z.number().default(0),
  scope: RuleScopeSchema.default('turn'),
  enabled: z.boolean().default(true),
  memoryCapture: z
    .object({
      eventType: z.string(),
      contentTemplate: z.string(),
      importance: z.number().min(0).max(10).default(5),
      sentiment: z.number().min(-3).max(3).default(0),
      tiers: z.array(OutcomeTierSchema).default(['very_positive']),
      owner: z.enum(['target', 'actor', 'both']).default('target'),
    })
    .optional(),
})

export const DialogueLineRoleSchema = z.enum(['perform', 'respond'])

export const DialogueTemplateSchema = z.object({
  id: z.string(),
  text: z.string(),
  actionId: z.string().optional(),
  outcomeTier: OutcomeTierSchema.optional(),
  /** perform = line when doing the action; respond = reply after someone else acted */
  lineRole: DialogueLineRoleSchema.default('perform'),
  respondsToActionId: z.string().optional(),
  tone: z.string().optional(),
  tags: z.array(z.string()).default([]),
  enabled: z.boolean().default(true),
  sortOrder: z.number().default(0),
  isFallback: z.boolean().default(false),
  conditions: ConditionNodeSchema.optional(),
})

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
  mood: z.number().min(-100).max(100).default(0),
  energy: z.number().min(0).max(100).default(80),
  socialBattery: z.number().min(0).max(100).default(80),
})

export const CharacterStatusSchema = z.enum(['active', 'archived'])

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().min(0).optional(),
  gender: z.string().optional(),
  pronouns: z.string().optional(),
  description: z.string().default(''),
  avatarRef: z.string().optional(),
  traitAssignments: z.array(TraitAssignmentSchema).default([]),
  interestValues: z.array(InterestValueSchema).default([]),
  socialPreferenceValues: z.array(PreferenceValueSchema).default([]),
  skillLevels: z.array(SkillLevelSchema).default([]),
  emotionalState: EmotionalStateSchema.default({
    mood: 0,
    energy: 80,
    socialBattery: 80,
  }),
  status: CharacterStatusSchema.default('active'),
})

export const RelationshipSchema = z.object({
  id: z.string(),
  sourceCharacterId: z.string(),
  targetCharacterId: z.string(),
  affinity: z.number().min(-100).max(100).default(0),
  trust: z.number().min(0).max(100).default(20),
  familiarity: z.number().min(0).max(100).default(10),
  narrativeFlags: z.array(z.string()).default([]),
})

export const SessionNarrativeSchema = z.object({
  topicInterestId: z.string().optional(),
  flags: z.array(z.string()).default([]),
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
})

export const LlmSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  model: z.string().default('gemini-3.8-flash'),
  temperature: z.number().min(0).max(2).default(0.9),
  maxOutputTokens: z.number().default(256),
  historyTurns: z.number().min(0).max(30).default(8),
  styleNotes: z.string().default(''),
})

export const DialogueSourceSchema = z.enum(['template', 'llm', 'llm_pending'])

export const ProjectSettingsSchema = z.object({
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
    .default({ affinity: 0, trust: 20, familiarity: 10 }),
  memoryDecayPerDay: z.number().min(0).max(1).default(0.05),
  llm: LlmSettingsSchema.default({
    enabled: true,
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

export const ConversationTurnSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  actorId: z.string(),
  targetId: z.string(),
  actionId: z.string(),
  topicInterestId: z.string().optional(),
  score: z.number(),
  outcomeTier: OutcomeTierSchema,
  dialogueTemplateId: z.string().optional(),
  renderedDialogue: z.string(),
  scoreBreakdown: z.array(
    z.object({
      component: z.string(),
      amount: z.number(),
      detail: z.string().optional(),
    }),
  ),
  matchedRuleIds: z.array(z.string()).default([]),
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
})

export const ConversationSessionSchema = z.object({
  id: z.string(),
  participantIds: z.tuple([z.string(), z.string()]),
  initiatorId: z.string(),
  startedAt: z.string(),
  endedAt: z.string().optional(),
  turnIds: z.array(z.string()).default([]),
  status: z.enum(['active', 'ended']).default('active'),
  narrative: SessionNarrativeSchema.default({ flags: [] }),
})

export const SCHEMA_VERSION = 4

export const ProjectOriginSchema = z.enum([
  'starter',
  'custom',
  'master',
  'master_lite',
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
  actions: z.array(ActionDefinitionSchema).default([]),
  rules: z.array(RuleDefinitionSchema).default([]),
  narrativeFlags: z.array(NarrativeFlagDefinitionSchema).default([]),
  dialogueTemplates: z.array(DialogueTemplateSchema).default([]),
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
export type TraitDefinition = z.infer<typeof TraitDefinitionSchema>
export type ActionDefinition = z.infer<typeof ActionDefinitionSchema>
export type NarrativeFlagDefinition = z.infer<
  typeof NarrativeFlagDefinitionSchema
>
export type SessionNarrative = z.infer<typeof SessionNarrativeSchema>
export type RuleDefinition = z.infer<typeof RuleDefinitionSchema>
export type DialogueTemplate = z.infer<typeof DialogueTemplateSchema>
export type Relationship = z.infer<typeof RelationshipSchema>
export type ConversationSession = z.infer<typeof ConversationSessionSchema>
export type ConversationTurn = z.infer<typeof ConversationTurnSchema>
export type OutcomeTier = z.infer<typeof OutcomeTierSchema>
export type MemoryRecord = z.infer<typeof MemoryRecordSchema>
export type LlmSettings = z.infer<typeof LlmSettingsSchema>
export type DialogueSource = z.infer<typeof DialogueSourceSchema>
export type StateEffect = z.infer<typeof StateEffectSchema>