/** Merge records by id; incoming wins on key collision when preserveExisting is false. */
export function mergeById<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  options?: { preferExisting?: boolean },
): T[] {
  const byId = new Map(existing.map((x) => [x.id, x]))
  for (const item of incoming) {
    const cur = byId.get(item.id)
    byId.set(
      item.id,
      cur && options?.preferExisting ? { ...item, ...cur, id: item.id } : item,
    )
  }
  return [...byId.values()]
}