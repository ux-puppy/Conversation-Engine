import type { Project } from '../../schema/entities'

export const TIER_THRESHOLD_LABELS = {
  negativeMax: 'Negative tier ceiling',
  neutralMax: 'Neutral tier ceiling',
  positiveMax: 'Positive tier ceiling',
} as const

export const COMPONENT_CAP_LABELS: Record<
  keyof Project['settings']['componentCaps'],
  string
> = {
  actionBase: 'Action base',
  preferenceMatch: 'Preference match',
  relevantSkill: 'Relevant skill',
  relationshipContext: 'Relationship context',
  emotionalState: 'Emotional state',
  traitRuleModifiers: 'Trait rule modifiers',
  ruleModifiers: 'Rule modifiers',
  memory: 'Memory',
  randomVariance: 'Random variance',
  deliveryBonus: 'Delivery bonus',
  riskPenalty: 'Risk penalty',
}

export type SettingsSectionId =
  | 'general'
  | 'scoring'
  | 'simulation'
  | 'ai'
  | 'presets'
  | 'data'
  | 'validation'

export const SETTINGS_SECTIONS: {
  id: SettingsSectionId
  label: string
}[] = [
  { id: 'general', label: 'General' },
  { id: 'scoring', label: 'Scoring' },
  { id: 'simulation', label: 'Simulation' },
  { id: 'ai', label: 'AI dialogue' },
  { id: 'presets', label: 'Presets' },
  { id: 'data', label: 'Import & export' },
  { id: 'validation', label: 'Validation' },
]