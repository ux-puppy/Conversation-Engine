import type { NarrativeFlagDefinition } from '../../schema/entities'
import { loadMasterCatalog } from './loadCatalog'
import { flagId, slugify } from './slug'

function scopeTag(source: string): string {
  if (source.includes('relationship')) return 'relationship'
  if (source.includes('character')) return 'character'
  if (source.includes('knowledge')) return 'knowledge'
  if (source.includes('negative')) return 'negative'
  if (source.includes('context')) return 'world'
  if (source.includes('conversation') || source.includes('beat')) return 'session'
  return 'session'
}

export function buildNarrativeFlags(): NarrativeFlagDefinition[] {
  const catalog = loadMasterCatalog()
  const byKey = new Map<string, NarrativeFlagDefinition>()
  let sort = 0

  const add = (name: string, description: string, source: string) => {
    const key = slugify(name)
    if (byKey.has(key)) return
    byKey.set(key, {
      id: flagId(name),
      name,
      description: `${description} (${scopeTag(source)})`,
      enabled: true,
      sortOrder: sort++,
    })
  }

  const beats =
    'items' in catalog.sections.beats
      ? catalog.sections.beats.items
      : catalog.sections.beats
  for (const name of beats) {
    add(name, 'Conversation beat', 'beat')
  }

  const flagSections = [
    ...catalog.sections.narrativeFlags.groups,
    ...catalog.sections.relationshipFlags.groups,
    ...catalog.sections.context.groups,
  ]

  for (const g of flagSections) {
    for (const name of g.items) {
      add(name, g.label, g.id)
    }
  }

  // Context flags with ctx_ prefix for rules
  for (const g of catalog.sections.context.groups) {
    for (const name of g.items) {
      const id = `nflag_ctx_${slugify(name)}`
      const key = slugify(`ctx_${name}`)
      if (byKey.has(key)) continue
      byKey.set(key, {
        id,
        name: `Context: ${name}`,
        description: `${g.label}: ${name}`,
        enabled: true,
        sortOrder: sort++,
      })
    }
  }

  return [...byKey.values()].sort((a, b) => a.sortOrder - b.sortOrder)
}