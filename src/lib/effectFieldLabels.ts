import { feelingStatLabel, projectFeelingStats } from './emotionalFeelings'
import { projectRelationshipProperties } from './relationshipProperties'
import type { Project } from '../schema/entities'

export function formatEffectFieldLabel(project: Project, field: string): string {
  const stat = projectFeelingStats(project).find((s) => s.id === field)
  if (stat) return feelingStatLabel(stat)
  const prop = projectRelationshipProperties(project).find((p) => p.id === field)
  if (prop) return prop.name
  return field
}