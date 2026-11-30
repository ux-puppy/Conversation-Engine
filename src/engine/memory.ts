import type { MemoryRecord } from '../schema/entities'

export function currentImportance(
  m: MemoryRecord,
  now: Date = new Date(),
): number {
  if (!m.decayConfig.enabled) return m.baseImportance
  const days =
    (now.getTime() - new Date(m.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  return Math.max(0, m.baseImportance - days * m.decayConfig.ratePerDay * 10)
}

export function memoryContextScore(
  memories: MemoryRecord[],
  ownerId: string,
  relatedId: string,
  cap: number,
): number {
  let sum = 0
  for (const m of memories) {
    if (m.ownerCharacterId !== ownerId || m.relatedCharacterId !== relatedId)
      continue
    sum += (m.sentiment * currentImportance(m)) / 10
  }
  return Math.max(-cap, Math.min(cap, sum))
}