import { newId } from '../../schema/ids'
import type {
  DialogueActDefinition,
  MemoryRecord,
  OutcomeTier,
  Project,
} from '../../schema/entities'
import { renderDialogue } from '../../dialogue/retrieve'
import type { EvalContext } from '../../engine/conditions'

export function captureMemoriesFromAct(
  project: Project,
  act: DialogueActDefinition,
  tier: OutcomeTier,
  ctx: EvalContext,
): MemoryRecord[] {
  const mc = act.memoryCapture
  if (!mc) return []
  const tiers = mc.tiers ?? ['very_positive']
  if (!tiers.includes(tier)) return []

  const content = renderDialogue(mc.contentTemplate, {
    actorName: ctx.actor.name,
    targetName: ctx.target.name,
    topic: ctx.topic,
  })

  const owner = mc.owner ?? 'target'
  const records: MemoryRecord[] = []
  const push = (ownerId: string, relatedId: string) => {
    records.push({
      id: newId('mem'),
      ownerCharacterId: ownerId,
      relatedCharacterId: relatedId,
      eventType: mc.eventType,
      content,
      sentiment: mc.sentiment,
      importance: mc.importance,
      baseImportance: mc.importance,
      createdAt: new Date().toISOString(),
      decayConfig: {
        enabled: true,
        ratePerDay: project.settings.memoryDecayPerDay,
      },
    })
  }
  if (owner === 'target' || owner === 'both') {
    push(ctx.target.id, ctx.actor.id)
  }
  if (owner === 'actor' || owner === 'both') {
    push(ctx.actor.id, ctx.target.id)
  }
  return records
}

/** @deprecated */
export const captureMemoriesFromAction = captureMemoriesFromAct