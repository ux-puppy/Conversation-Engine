import type { OutcomeTier, Project } from '../schema/entities'

export function scoreToTier(score: number, project: Project): OutcomeTier {
  const t = project.settings.tierThresholds
  if (score <= t.negativeMax) return 'negative'
  if (score <= t.neutralMax) return 'neutral'
  if (score <= t.positiveMax) return 'positive'
  return 'very_positive'
}

export function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score))
}

export function clampComponent(
  value: number,
  cap: number,
): number {
  return Math.max(-cap, Math.min(cap, value))
}