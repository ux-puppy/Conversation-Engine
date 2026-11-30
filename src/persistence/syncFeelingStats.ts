import {
  BUILTIN_FEELING_STAT_IDS,
  buildDefaultFeelingStats,
} from './buildDefaultFeelingStats'
import { defaultEmotionalStateFromStats } from '../lib/emotionalFeelings'
import type { FeelingStatDefinition, Project } from '../schema/entities'

function mergeBuiltinStats(
  existing: FeelingStatDefinition[],
): FeelingStatDefinition[] {
  const byId = new Map(existing.map((s) => [s.id, s]))
  const defaults = buildDefaultFeelingStats()
  for (const d of defaults) {
    if (!byId.has(d.id)) {
      byId.set(d.id, d)
    } else {
      const cur = byId.get(d.id)!
      byId.set(d.id, {
        ...d,
        ...cur,
        builtin: true,
        id: d.id,
        kind: cur.kind ?? d.kind,
      })
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  )
}

export function ensureProjectFeelingStats(project: Project): Project {
  const feelingStats = mergeBuiltinStats(project.feelingStats ?? [])
  const defaults = defaultEmotionalStateFromStats(feelingStats)
  const characters = project.characters.map((c) => {
    const next: Record<string, number> = { ...defaults, ...c.emotionalState }
    for (const stat of feelingStats) {
      if (!(stat.id in next)) next[stat.id] = stat.kind === 'vital' ? 80 : 0
    }
    for (const key of Object.keys(next)) {
      if (!feelingStats.some((s) => s.id === key)) {
        delete next[key]
      }
    }
    return { ...c, emotionalState: next as typeof c.emotionalState }
  })
  return { ...project, feelingStats, characters }
}

export function isBuiltinFeelingStatId(id: string): boolean {
  return BUILTIN_FEELING_STAT_IDS.has(id)
}

export function feelingStatDefaultValue(stat: FeelingStatDefinition): number {
  if (stat.kind === 'vital') {
    return stat.id === 'energy' || stat.id === 'socialBattery' ? 80 : 50
  }
  return 0
}