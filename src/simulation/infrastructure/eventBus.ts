export type SimulationEventMap = {
  'conversation.started': { sessionId: string; participantIds: string[] }
  'interaction.performed': { sessionId: string; turnId: string; actionId: string }
  'reaction.resolved': { sessionId: string; turnId: string; outcome: string }
  'state.updated': { sessionId: string; turnId: string }
  'memory.recorded': { memoryId: string; ownerId: string }
  'conversation.ended': { sessionId: string; reason: string }
}

type Handler<K extends keyof SimulationEventMap> = (
  payload: SimulationEventMap[K],
) => void

export class SimulationEventBus {
  private listeners = new Map<string, Set<Handler<keyof SimulationEventMap>>>()

  on<K extends keyof SimulationEventMap>(
    event: K,
    handler: Handler<K>,
  ): () => void {
    const set =
      this.listeners.get(event) ??
      new Set<Handler<keyof SimulationEventMap>>()
    set.add(handler as Handler<keyof SimulationEventMap>)
    this.listeners.set(event, set)
    return () => set.delete(handler as Handler<keyof SimulationEventMap>)
  }

  emit<K extends keyof SimulationEventMap>(
    event: K,
    payload: SimulationEventMap[K],
  ): void {
    const set = this.listeners.get(event)
    if (!set) return
    for (const h of set) {
      h(payload)
    }
  }
}