import type { z } from 'zod'
import type {
  ActionMemoryCaptureSchema,
  NarrativeEffectsSchema,
} from '../schema/entities'

export type NarrativeEffects = NonNullable<
  z.infer<typeof NarrativeEffectsSchema>
>
export type MemoryCapture = z.infer<typeof ActionMemoryCaptureSchema>

export function narrativeEffects(
  patch: Partial<NarrativeEffects> = {},
): NarrativeEffects {
  return {
    addSessionFlags: [],
    removeSessionFlags: [],
    addRelationshipFlags: [],
    removeRelationshipFlags: [],
    ...patch,
  }
}

export function memoryCapture(
  patch: Partial<MemoryCapture> & Pick<MemoryCapture, 'eventType' | 'contentTemplate'>,
): MemoryCapture {
  return {
    importance: 5,
    sentiment: 0,
    tiers: ['very_positive'],
    owner: 'target',
    ...patch,
  }
}