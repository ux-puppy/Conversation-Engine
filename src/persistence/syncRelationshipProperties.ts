import {
  BUILTIN_RELATIONSHIP_PROPERTY_IDS,
  buildDefaultRelationshipProperties,
} from './buildDefaultRelationshipProperties'
import { relationshipDefaultsFromProperties } from '../lib/relationshipProperties'
import type { Project, RelationshipPropertyDefinition } from '../schema/entities'

function mergeBuiltinProperties(
  existing: RelationshipPropertyDefinition[],
): RelationshipPropertyDefinition[] {
  const byId = new Map(existing.map((p) => [p.id, p]))
  for (const d of buildDefaultRelationshipProperties()) {
    if (!byId.has(d.id)) byId.set(d.id, d)
    else {
      const cur = byId.get(d.id)!
      byId.set(d.id, { ...d, ...cur, id: d.id, builtin: true })
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  )
}

export function isBuiltinRelationshipPropertyId(id: string): boolean {
  return BUILTIN_RELATIONSHIP_PROPERTY_IDS.has(id)
}

export function relationshipPropertyDefaultValue(
  prop: RelationshipPropertyDefinition,
): number {
  return prop.defaultValue
}

export function ensureProjectRelationshipProperties(project: Project): Project {
  const relationshipProperties = mergeBuiltinProperties(
    project.relationshipProperties ?? [],
  )
  const defaultMap = relationshipDefaultsFromProperties({
    ...project,
    relationshipProperties,
  })
  const existingDefaults = project.settings.relationshipDefaults ?? {}
  const relationshipDefaults = {
    ...defaultMap,
    ...existingDefaults,
  }
  for (const p of relationshipProperties) {
    if (!(p.id in relationshipDefaults)) {
      relationshipDefaults[p.id] = p.defaultValue
    }
  }
  const relationships = project.relationships.map((r) => {
    const next = { ...r } as Record<string, number | string | string[]>
    for (const p of relationshipProperties) {
      if (!(p.id in next) || typeof next[p.id] !== 'number') {
        next[p.id] = (relationshipDefaults[p.id] ?? p.defaultValue) as number
      }
    }
    return next as typeof r
  })
  return {
    ...project,
    relationshipProperties,
    settings: { ...project.settings, relationshipDefaults },
    relationships,
  }
}