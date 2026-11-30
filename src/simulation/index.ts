import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../schema/entities'
import type { DialoguePickContext } from '../dialogue/select'
import { applyConversationState } from '../engine/applyConversationState'
import { buildContext } from './infrastructure/buildContext'
import { SimulationEventBus } from './infrastructure/eventBus'
import { rankInteractions } from './interactions/evaluator'
import { isInteractionAllowed } from './interactions/evaluator'
import { selectInteractionForCharacter } from './autonomy/selectInteraction'
import { startConversation, endConversation } from './conversation/session'
import { processTurn } from './loop/processTurn'

export type SimulationRuntime = {
  project: Project
  bus: SimulationEventBus
  startConversation: (
    participantA: string,
    participantB: string,
    initiatorId: string,
  ) => ConversationSession
  performInteraction: (input: {
    session: ConversationSession
    actorId: string
    targetId: string
    actionId: string
    turnIndex: number
    topicInterestId?: string
    dialoguePick?: DialoguePickContext
  }) =>
    | { ok: false; reasons: string[] }
    | {
        ok: true
        project: Project
        session: ConversationSession
        turn: ConversationTurn
        memories: MemoryRecord[]
      }
  performInteractionWithNpcReply: (input: {
    session: ConversationSession
    playerId: string
    npcId: string
    actionId: string
    turnIndexStart: number
    topicInterestId?: string
  }) =>
    | { ok: false; reasons: string[] }
    | {
        ok: true
        project: Project
        session: ConversationSession
        turns: ConversationTurn[]
        memories: MemoryRecord[]
        sessionEnded: boolean
      }
  autoReply: (
    session: ConversationSession,
    npcId: string,
    playerId: string,
    turnIndex: number,
    lastPlayerActionId: string,
  ) => string | null
  endConversation: (session: ConversationSession, reason: string) => ConversationSession
  inspectAvailableInteractions: (
    session: ConversationSession,
    actorId: string,
    targetId: string,
    turnIndex: number,
  ) => ReturnType<typeof rankInteractions>
  snapshot: () => Project
}

export function createSimulationRuntime(initial: Project): SimulationRuntime {
  let project = initial
  const bus = new SimulationEventBus()

  function applyTurnResult(
    session: ConversationSession,
    result: Extract<Awaited<ReturnType<typeof processTurn>>, { ok: true }>,
  ) {
    const action = project.actions.find((a) => a.id === result.turn.actionId)
    let nextSession = {
      ...result.updatedSession,
      turnIds: [...session.turnIds, result.turn.id],
    }
    if (action?.endsConversation) {
      nextSession = endConversation(nextSession, 'action')
      bus.emit('conversation.ended', { sessionId: session.id, reason: 'action' })
    }
    applyConversationState(project, result.state)
    project.turns.push(result.turn)
    project.memories.push(...result.memories)
    const sessIdx = project.sessions.findIndex((s) => s.id === session.id)
    if (sessIdx >= 0) {
      project.sessions[sessIdx] = nextSession
    }
    project.updatedAt = new Date().toISOString()
    return nextSession
  }

  return {
    get project() {
      return project
    },
    bus,
    startConversation(participantA, participantB, initiatorId) {
      const session = startConversation(
        project,
        participantA,
        participantB,
        initiatorId,
      )
      project = {
        ...project,
        sessions: [...project.sessions, session],
        updatedAt: new Date().toISOString(),
      }
      bus.emit('conversation.started', {
        sessionId: session.id,
        participantIds: [participantA, participantB],
      })
      return session
    },
    performInteraction(input) {
      const result = processTurn({
        project,
        session: input.session,
        actorId: input.actorId,
        targetId: input.targetId,
        actionId: input.actionId,
        turnIndex: input.turnIndex,
        topicInterestId: input.topicInterestId,
        dialoguePick: input.dialoguePick,
        bus,
      })
      if (!result.ok) {
        return { ok: false, reasons: result.selection.reasons }
      }
      const session = applyTurnResult(input.session, result)
      return {
        ok: true,
        project,
        session,
        turn: result.turn,
        memories: result.memories,
      }
    },
    performInteractionWithNpcReply(input) {
      const player = processTurn({
        project,
        session: input.session,
        actorId: input.playerId,
        targetId: input.npcId,
        actionId: input.actionId,
        turnIndex: input.turnIndexStart,
        topicInterestId: input.topicInterestId,
        bus,
      })
      if (!player.ok) {
        return { ok: false, reasons: player.selection.reasons }
      }
      const turns: ConversationTurn[] = [player.turn]
      const memories = [...player.memories]
      let session = applyTurnResult(input.session, player)
      const playerAction = project.actions.find((a) => a.id === input.actionId)
      let sessionEnded = playerAction?.endsConversation ?? false

      if (!sessionEnded && session.status === 'active') {
        let npcActionId = selectInteractionForCharacter(
          project,
          buildContext({
            project,
            session,
            actorId: input.npcId,
            targetId: input.playerId,
          }),
          session.id,
          input.turnIndexStart + 1,
          input.actionId,
        )
        if (!npcActionId) {
          const fallback = project.actions.find(
            (a) =>
              a.enabled &&
              !a.endsConversation &&
              a.tags.includes('reactive'),
          )
          npcActionId = fallback?.id ?? input.actionId
        }
        if (npcActionId) {
          const npc = processTurn({
            project,
            session,
            actorId: input.npcId,
            targetId: input.playerId,
            actionId: npcActionId,
            turnIndex: input.turnIndexStart + 1,
            bus,
          })
          if (npc.ok) {
            turns.push(npc.turn)
            memories.push(...npc.memories)
            session = applyTurnResult(session, npc)
            const npcAction = project.actions.find((a) => a.id === npcActionId)
            sessionEnded = npcAction?.endsConversation ?? false
          }
        }
      }

      return {
        ok: true,
        project,
        session,
        turns,
        memories,
        sessionEnded,
      }
    },
    autoReply(session, npcId, playerId, turnIndex, lastPlayerActionId) {
      const ctx = buildContext({
        project,
        session,
        actorId: npcId,
        targetId: playerId,
      })
      return selectInteractionForCharacter(
        project,
        ctx,
        session.id,
        turnIndex,
        lastPlayerActionId,
      )
    },
    endConversation(session, reason) {
      const ended = endConversation(session, reason)
      project = {
        ...project,
        sessions: project.sessions.map((s) =>
          s.id === session.id ? ended : s,
        ),
        updatedAt: new Date().toISOString(),
      }
      bus.emit('conversation.ended', { sessionId: session.id, reason })
      return ended
    },
    inspectAvailableInteractions(session, actorId, targetId, turnIndex) {
      const ctx = buildContext({ project, session, actorId, targetId })
      return rankInteractions(project, ctx, turnIndex).filter((r) =>
        isInteractionAllowed(r),
      )
    },
    snapshot() {
      return structuredClone(project)
    },
  }
}

export { processTurn } from './loop/processTurn'
export { SimulationEventBus } from './infrastructure/eventBus'
export { buildContext } from './infrastructure/buildContext'