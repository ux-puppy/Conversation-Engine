import type { FeelingStatDefinition } from '../schema/entities'

const decayDefaults = {
  decayPolicy: 'none' as const,
  decayRatePerDay: 0,
  decayGraceDays: 0,
}

/** Canonical feeling stats seeded into every project (Definition Libraries → Feelings). */
export function buildDefaultFeelingStats(): FeelingStatDefinition[] {
  return [
    {
      id: 'mood',
      name: 'Overall mood',
      description:
        'General emotional tone. Gates warm greeting variants via Project Settings.',
      kind: 'bipolar',
      negativeLabel: 'Low',
      positiveLabel: 'Upbeat',
      enabled: true,
      sortOrder: 0,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'happiness',
      name: 'Happy ↔ Sad',
      description: 'Sad on the left, happy on the right (−100…100).',
      kind: 'bipolar',
      negativeLabel: 'Sad',
      positiveLabel: 'Happy',
      enabled: true,
      sortOrder: 1,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'flirtiness',
      name: 'Flirty ↔ Reserved',
      description: 'How open someone is to romantic or flirty signals.',
      kind: 'bipolar',
      negativeLabel: 'Reserved',
      positiveLabel: 'Flirty',
      enabled: true,
      sortOrder: 2,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'anger',
      name: 'Angry ↔ Calm',
      description: 'Irritation and anger versus calm.',
      kind: 'bipolar',
      negativeLabel: 'Calm',
      positiveLabel: 'Angry',
      enabled: true,
      sortOrder: 3,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'anxiety',
      name: 'Anxious ↔ Calm',
      description: 'Nerves and worry versus ease.',
      kind: 'bipolar',
      negativeLabel: 'Calm',
      positiveLabel: 'Anxious',
      enabled: true,
      sortOrder: 4,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'playfulness',
      name: 'Playful ↔ Serious',
      description: 'Light, playful energy versus sober seriousness.',
      kind: 'bipolar',
      negativeLabel: 'Serious',
      positiveLabel: 'Playful',
      enabled: true,
      sortOrder: 5,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'energy',
      name: 'Energy',
      description: 'Physical and mental energy (0…100).',
      kind: 'vital',
      enabled: true,
      sortOrder: 6,
      builtin: true,
      ...decayDefaults,
    },
    {
      id: 'socialBattery',
      name: 'Social battery',
      description: 'Capacity for social interaction (0…100).',
      kind: 'vital',
      enabled: true,
      sortOrder: 7,
      builtin: true,
      ...decayDefaults,
    },
  ]
}

export const BUILTIN_FEELING_STAT_IDS = new Set(
  buildDefaultFeelingStats().map((s) => s.id),
)