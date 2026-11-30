import { buildDefaultRelationshipProperties } from '../persistence/buildDefaultRelationshipProperties'
import { clampEmotionalField } from './emotionalFeelings'
import type {
  Project,
  Relationship,
  RelationshipPropertyDefinition,
} from '../schema/entities'

export function projectRelationshipProperties(
  project?: Project | null,
): RelationshipPropertyDefinition[] {
  return project?.relationshipProperties?.length
    ? project.relationshipProperties
    : buildDefaultRelationshipProperties()
}

export function enabledRelationshipProperties(
  project?: Project | null,
): RelationshipPropertyDefinition[] {
  return [...projectRelationshipProperties(project)]
    .filter((p) => p.enabled !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
}

export function relationshipPropertyLabel(
  prop: RelationshipPropertyDefinition,
): string {
  if (prop.kind === 'bipolar' && prop.negativeLabel && prop.positiveLabel) {
    return `${prop.positiveLabel} ↔ ${prop.negativeLabel}`
  }
  return prop.name
}

export function relationshipDefaultsFromProperties(
  project?: Project | null,
): Record<string, number> {
  const out: Record<string, number> = {}
  for (const p of projectRelationshipProperties(project)) {
    out[p.id] = p.defaultValue
  }
  return out
}

export function normalizeRelationship(
  raw: Relationship,
  project?: Project | null,
): Relationship {
  const defaults = relationshipDefaultsFromProperties(project)
  const base: Record<string, unknown> = { ...raw }
  for (const p of projectRelationshipProperties(project)) {
    if (!(p.id in base) || typeof base[p.id] !== 'number') {
      base[p.id] = defaults[p.id] ?? 0
    }
  }
  return base as Relationship
}

export function clampRelationshipField(
  project: Project | null | undefined,
  field: string,
  value: number,
): number {
  const kind = projectRelationshipProperties(project).find((p) => p.id === field)
    ?.kind
  return clampEmotionalField(field, value, kind)
}

export function isRelationshipPropertyField(
  project: Project | null | undefined,
  field: string,
): boolean {
  return projectRelationshipProperties(project).some((p) => p.id === field)
}

export function relationshipEffectFields(project: Project): string[] {
  return enabledRelationshipProperties(project).map((p) => p.id)
}