import type { ConditionLeaf } from '../schema/conditions'

/** Stored comparator ids → labels shown in pickers and summaries. */
export const COMPARATOR_LABELS: Record<
  ConditionLeaf['comparator'],
  { label: string; short: string }
> = {
  eq: { label: 'Equals', short: 'equals' },
  neq: { label: 'Does not equal', short: 'does not equal' },
  gt: { label: 'Greater than', short: 'greater than' },
  gte: { label: 'At least', short: 'at least' },
  lt: { label: 'Less than', short: 'less than' },
  lte: { label: 'At most', short: 'at most' },
  has: { label: 'Has / includes', short: 'has' },
  notHas: { label: 'Does not have', short: 'does not have' },
}

export const COMPARATOR_OPTIONS = (
  Object.keys(COMPARATOR_LABELS) as ConditionLeaf['comparator'][]
).map((value) => ({
  value,
  label: COMPARATOR_LABELS[value].label,
}))

export function formatComparator(comparator: ConditionLeaf['comparator']) {
  return COMPARATOR_LABELS[comparator]?.short ?? comparator
}

/** Stored subject ids → labels shown in pickers and summaries. */
export const SUBJECT_LABELS: Record<ConditionLeaf['subject'], string> = {
  trait: 'Trait level',
  skill: 'Skill level',
  preference: 'Preference fit',
  interest: 'Interest level',
  mood: 'Overall mood',
  happiness: 'Happy ↔ Sad',
  flirtiness: 'Flirty ↔ Reserved',
  anger: 'Angry ↔ Calm',
  anxiety: 'Anxious ↔ Calm',
  playfulness: 'Playful ↔ Serious',
  energy: 'Energy',
  socialBattery: 'Social battery',
  affinity: 'Affinity',
  trust: 'Trust',
  familiarity: 'Familiarity',
  currentAction: 'Action being used now',
  recentAction: 'Action used last turn',
  ownLastAction: "Speaker's last action",
  topic: 'Conversation topic (text)',
  topicInterest: 'Session topic (interest)',
  sessionFlag: 'Session flag',
  relationshipFlag: 'Relationship flag',
  sessionAction: 'Action used this session',
  sharedMemory: 'Shared memory (text)',
  identityTag: 'Identity tag',
}

export const CONDITION_SUBJECTS = Object.keys(
  SUBJECT_LABELS,
) as ConditionLeaf['subject'][]

export const SUBJECT_OPTIONS = CONDITION_SUBJECTS.map((value) => ({
  value,
  label: SUBJECT_LABELS[value],
}))

export function formatSubject(subject: ConditionLeaf['subject']) {
  return SUBJECT_LABELS[subject] ?? subject
}

export function formatWho(who: ConditionLeaf['who']) {
  return who === 'actor' ? 'Speaker' : 'Listener'
}