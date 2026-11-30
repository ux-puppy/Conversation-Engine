import { z } from 'zod'

const CORE_SUBJECTS = [
  'trait',
  'skill',
  'preference',
  'interest',
  'mood',
  'happiness',
  'flirtiness',
  'anger',
  'anxiety',
  'playfulness',
  'energy',
  'socialBattery',
  'affinity',
  'trust',
  'familiarity',
  'topic',
  'recentAction',
  'ownLastAction',
  'currentAction',
  'topicInterest',
  'sessionFlag',
  'relationshipFlag',
  'sessionAction',
  'sharedMemory',
  'identityTag',
] as const

export type CoreConditionSubject = (typeof CORE_SUBJECTS)[number]

/** Core subjects plus custom feeling-stat ids from the project library. */
export const SubjectSchema = z.union([z.enum(CORE_SUBJECTS), z.string().min(1)])

export const WhoSchema = z.enum(['actor', 'target'])

export const ComparatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'has',
  'notHas',
])

export type ConditionLeaf = {
  type: 'leaf'
  who: z.infer<typeof WhoSchema>
  subject: z.infer<typeof SubjectSchema>
  refId?: string
  comparator: z.infer<typeof ComparatorSchema>
  value: string | number | boolean
}

export type ConditionGroup = {
  type: 'group'
  op: 'AND' | 'OR'
  children: ConditionNode[]
}

export type ConditionNode = ConditionLeaf | ConditionGroup

export const ConditionLeafSchema = z.object({
  type: z.literal('leaf'),
  who: WhoSchema,
  subject: SubjectSchema,
  refId: z.string().optional(),
  comparator: ComparatorSchema,
  value: z.union([z.string(), z.number(), z.boolean()]),
})

export const ConditionGroupSchema: z.ZodType<ConditionGroup> = z.lazy(() =>
  z.object({
    type: z.literal('group'),
    op: z.enum(['AND', 'OR']),
    children: z.array(ConditionNodeSchema),
  }),
)

export const ConditionNodeSchema: z.ZodType<ConditionNode> = z.lazy(() =>
  z.union([ConditionLeafSchema, ConditionGroupSchema]),
)

export function emptyConditionGroup(): ConditionGroup {
  return { type: 'group', op: 'AND', children: [] }
}