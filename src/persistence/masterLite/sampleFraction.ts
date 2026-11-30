/** Keep ~`fraction` of items, spread evenly across the list (min 1 when input non-empty). */
export function sampleEvenly<T>(items: T[], fraction: number): T[] {
  if (items.length === 0) return []
  if (fraction >= 1) return [...items]
  const target = Math.max(1, Math.round(items.length * fraction))
  if (target >= items.length) return [...items]
  const out: T[] = []
  for (let i = 0; i < target; i++) {
    const idx = Math.floor((i * items.length) / target)
    out.push(items[idx]!)
  }
  return dedupeByRef(out)
}

function dedupeByRef<T>(items: T[]): T[] {
  return [...new Set(items)]
}

export function mergeById<T extends { id: string }>(
  sampled: T[],
  required: T[],
): T[] {
  const map = new Map<string, T>()
  for (const item of [...sampled, ...required]) map.set(item.id, item)
  return [...map.values()]
}