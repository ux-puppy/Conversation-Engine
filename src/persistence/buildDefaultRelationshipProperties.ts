import type { RelationshipPropertyDefinition } from '../schema/entities'

export const RELATIONSHIP_PROPERTY_IDS = {
  affinity: 'affinity',
  trust: 'trust',
  familiarity: 'familiarity',
} as const

export function buildDefaultRelationshipProperties(): RelationshipPropertyDefinition[] {
  return [
    {
      id: RELATIONSHIP_PROPERTY_IDS.affinity,
      name: 'Affinity',
      description:
        'How much the source likes or dislikes the target (−100…100).',
      kind: 'bipolar',
      negativeLabel: 'Dislike',
      positiveLabel: 'Like',
      defaultValue: 0,
      enabled: true,
      sortOrder: 0,
      builtin: true,
      decayPolicy: 'none',
      decayRatePerDay: 0,
      decayGraceDays: 0,
    },
    {
      id: RELATIONSHIP_PROPERTY_IDS.trust,
      name: 'Trust',
      description: 'Willingness to rely on the other person (0…100).',
      kind: 'vital',
      defaultValue: 20,
      enabled: true,
      sortOrder: 1,
      builtin: true,
      decayPolicy: 'none',
      decayRatePerDay: 0,
      decayGraceDays: 0,
    },
    {
      id: RELATIONSHIP_PROPERTY_IDS.familiarity,
      name: 'Familiarity',
      description: 'How well they know each other (0…100).',
      kind: 'vital',
      defaultValue: 10,
      enabled: true,
      sortOrder: 2,
      builtin: true,
      decayPolicy: 'none',
      decayRatePerDay: 0,
      decayGraceDays: 0,
    },
  ]
}

export const BUILTIN_RELATIONSHIP_PROPERTY_IDS = new Set(
  buildDefaultRelationshipProperties().map((p) => p.id),
)