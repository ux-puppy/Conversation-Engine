import type { ConditionLeaf } from '../schema/conditions'
import { SUBJECT_LABELS, formatSubject as formatCoreSubject } from './conditionLabels'
import { enabledFeelingStats, feelingStatLabel } from './emotionalFeelings'
import {
  enabledRelationshipProperties,
  relationshipPropertyLabel,
} from './relationshipProperties'
import type { Project } from '../schema/entities'

export function buildSubjectOptions(project: Project) {
  const feeling = enabledFeelingStats(project).map((s) => ({
    value: s.id,
    label: feelingStatLabel(s),
  }))
  const relationship = enabledRelationshipProperties(project).map((p) => ({
    value: p.id,
    label: relationshipPropertyLabel(p),
  }))
  const core = (
    Object.keys(SUBJECT_LABELS) as ConditionLeaf['subject'][]
  ).map((value) => ({
    value: String(value),
    label: SUBJECT_LABELS[value as keyof typeof SUBJECT_LABELS] ?? String(value),
  }))
  const coreLabels = new Set(Object.keys(SUBJECT_LABELS))
  const extraFeeling = feeling.filter((f) => !coreLabels.has(f.value))
  const extraRel = relationship.filter((r) => !coreLabels.has(r.value))
  return [...core, ...extraFeeling, ...extraRel]
}

export function formatConditionSubject(
  subject: ConditionLeaf['subject'],
  project?: Project | null,
): string {
  const stat = project?.feelingStats?.find((s) => s.id === subject)
  if (stat) return feelingStatLabel(stat)
  const prop = project?.relationshipProperties?.find((p) => p.id === subject)
  if (prop) return relationshipPropertyLabel(prop)
  return formatCoreSubject(subject as keyof typeof SUBJECT_LABELS)
}