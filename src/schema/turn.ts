import { z } from 'zod'

export const OutcomeTierSchema = z.enum([
  'negative',
  'neutral',
  'positive',
  'very_positive',
])

const DialogueSourceSchema = z.enum(['template', 'llm', 'llm_pending'])

export const InteractionAvailabilitySchema = z.enum([
  'available',
  'discouraged',
  'blocked',
])

export const ScoreBreakdownItemSchema = z.object({
  component: z.string(),
  amount: z.number(),
  detail: z.string().optional(),
})

export const InteractionSelectionResultSchema = z.object({
  status: InteractionAvailabilitySchema,
  reasons: z.array(z.string()).default([]),
  chosenId: z.string().optional(),
  rankedCandidates: z
    .array(z.object({ actionId: z.string(), score: z.number() }))
    .default([]),
})

export const TurnExecutionResultSchema = z.object({
  score: z.number(),
  outcomeTier: OutcomeTierSchema,
  breakdown: z.array(ScoreBreakdownItemSchema).default([]),
})

export const ReactionOutcomeSchema = z.enum([
  'positive',
  'negative',
  'neutral',
  'mixed',
])

export type ReactionOutcome = z.infer<typeof ReactionOutcomeSchema>

export const TurnReactionResultSchema = z.object({
  disposition: z.number(),
  outcome: ReactionOutcomeSchema,
  breakdown: z.array(ScoreBreakdownItemSchema).default([]),
})

export const EffectResolutionSimpleSchema = z.object({
  who: z.string(),
  field: z.string(),
  baseDelta: z.number(),
  finalDelta: z.number(),
  before: z.number(),
  after: z.number(),
})

export const TurnResolutionResultSchema = z.object({
  success: z.boolean(),
  effectResolutions: z.array(EffectResolutionSimpleSchema).default([]),
  stateChanges: z.array(
    z.object({
      who: z.string(),
      field: z.string(),
      before: z.number(),
      after: z.number(),
    }),
  ),
})

export const TurnDialogueResultSchema = z.object({
  templateId: z.string().optional(),
  rendered: z.string(),
  source: DialogueSourceSchema.optional(),
  templateDialogue: z.string().optional(),
  llmError: z.string().optional(),
})

export type InteractionSelectionResult = z.infer<
  typeof InteractionSelectionResultSchema
>
export type TurnExecutionResult = z.infer<typeof TurnExecutionResultSchema>
export type TurnReactionResult = z.infer<typeof TurnReactionResultSchema>
export type TurnResolutionResult = z.infer<typeof TurnResolutionResultSchema>
export type TurnDialogueResult = z.infer<typeof TurnDialogueResultSchema>