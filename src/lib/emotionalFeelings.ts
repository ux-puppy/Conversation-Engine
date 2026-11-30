import { buildDefaultFeelingStats } from '../persistence/buildDefaultFeelingStats'
import { feelingStatDefaultValue } from '../persistence/syncFeelingStats'
import { relationshipEffectFields } from './relationshipProperties'
import { formatFeelingMood } from './moodFeeling'
import type {
  EmotionalState,
  FeelingStatDefinition,
  Project,
} from '../schema/entities'

/** Bipolar feeling stats (-100…100). Negative and positive poles are human labels for authors. */
export const BIPOLAR_FEELING_KEYS = [
  'mood',
  'happiness',
  'flirtiness',
  'anger',
  'anxiety',
  'playfulness',
] as const

export type BipolarFeelingKey = (typeof BIPOLAR_FEELING_KEYS)[number]

export const FEELING_FIELD_LABELS: Record<BipolarFeelingKey, string> = {
  mood: 'Overall mood',
  happiness: 'Happy ↔ Sad',
  flirtiness: 'Flirty ↔ Reserved',
  anger: 'Angry ↔ Calm',
  anxiety: 'Anxious ↔ Calm',
  playfulness: 'Playful ↔ Serious',
}

export const VITAL_FIELD_KEYS = ['energy', 'socialBattery'] as const

export type VitalFeelingKey = (typeof VITAL_FIELD_KEYS)[number]

export const VITAL_FIELD_LABELS: Record<VitalFeelingKey, string> = {
  energy: 'Energy',
  socialBattery: 'Social battery',
}

export const EMOTIONAL_EFFECT_FIELDS = [
  ...BIPOLAR_FEELING_KEYS,
  ...VITAL_FIELD_KEYS,
  'affinity',
  'trust',
  'familiarity',
] as const

export function projectFeelingStats(project?: Project | null): FeelingStatDefinition[] {
  return project?.feelingStats?.length
    ? project.feelingStats
    : buildDefaultFeelingStats()
}

export function enabledFeelingStats(
  project?: Project | null,
): FeelingStatDefinition[] {
  return [...projectFeelingStats(project)]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
}

export function feelingStatLabel(stat: FeelingStatDefinition): string {
  if (stat.name.includes('↔')) return stat.name
  if (stat.kind === 'bipolar' && stat.negativeLabel && stat.positiveLabel) {
    return `${stat.positiveLabel} ↔ ${stat.negativeLabel}`
  }
  return stat.name
}

export function defaultEmotionalStateFromStats(
  stats: FeelingStatDefinition[],
): EmotionalState {
  const out: Record<string, number> = {}
  for (const s of stats) {
    out[s.id] = feelingStatDefaultValue(s)
  }
  return out as EmotionalState
}

export function defaultEmotionalState(project?: Project | null): EmotionalState {
  return defaultEmotionalStateFromStats(projectFeelingStats(project))
}

/** Ensure saved characters have every feeling field (repair / import). */
export function normalizeEmotionalState(
  raw: Partial<EmotionalState> | undefined,
  project?: Project | null,
): EmotionalState {
  const base = defaultEmotionalState(project)
  if (!raw) return base
  const merged = { ...base } as Record<string, number>
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'number') merged[k] = v
  }
  return merged as EmotionalState
}

export function emotionalEffectFields(project: Project): string[] {
  const feeling = enabledFeelingStats(project).map((s) => s.id)
  const rel = relationshipEffectFields(project)
  return [...new Set([...feeling, ...rel])]
}

export function feelingStatKind(
  project: Project | null | undefined,
  field: string,
): FeelingStatDefinition['kind'] | undefined {
  return projectFeelingStats(project).find((s) => s.id === field)?.kind
}

export function isProjectEmotionalField(
  project: Project | null | undefined,
  field: string,
): boolean {
  return projectFeelingStats(project).some((s) => s.id === field)
}

function clampBipolar(n: number): number {
  return Math.max(-100, Math.min(100, n))
}

export function clampEmotionalField(
  field: string,
  value: number,
  kind?: FeelingStatDefinition['kind'],
): number {
  const resolved =
    kind ??
    (field === 'energy' || field === 'socialBattery' ? 'vital' : 'bipolar')
  if (resolved === 'vital') {
    return Math.max(0, Math.min(100, value))
  }
  return clampBipolar(value)
}

/** Dominant non-neutral feelings for compact UI. */
export function formatFeelingStrip(state: EmotionalState): string {
  const bits: string[] = []
  const pushIf = (
    key: BipolarFeelingKey,
    neg: string,
    pos: string,
    threshold = 18,
  ) => {
    const v = state[key]
    if (v >= threshold) bits.push(pos)
    else if (v <= -threshold) bits.push(neg)
  }
  pushIf('happiness', 'sad', 'happy')
  pushIf('flirtiness', 'reserved', 'flirty')
  pushIf('anger', 'calm', 'angry')
  pushIf('anxiety', 'relaxed', 'anxious')
  pushIf('playfulness', 'serious', 'playful')
  if (bits.length === 0) {
    if (state.mood >= 25) bits.push('upbeat')
    else if (state.mood <= -20) bits.push('low')
    else bits.push('neutral')
  }
  return bits.slice(0, 3).join(', ')
}

/** One-line summary for simulation header / insights. */
export function formatEmotionalStateLine(
  state: EmotionalState,
  warmMoodThreshold?: number,
): string {
  const tags = formatFeelingStrip(state)
  const mood = formatFeelingMood(state.mood, warmMoodThreshold)
  return `${tags} · ${mood}`
}

export function formatEmotionalStateDetail(state: EmotionalState): string {
  const parts = BIPOLAR_FEELING_KEYS.map(
    (k) => `${FEELING_FIELD_LABELS[k].split(' ↔ ')[0] ?? k} ${state[k]}`,
  )
  return `${parts.join(' · ')} · energy ${state.energy} · social ${state.socialBattery}`
}