import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../schema/entities'
import { applyConversationState } from '../engine/applyConversationState'
import { SimulationEventBus } from './infrastructure/eventBus'
import { startConversation, endConversation } from './conversation/session'
import { processTurn } from './loop/processTurn'
import type { PlanTurnOptions } from '../planner/planTurn'

export type SimulationRuntime = {
  project: Project
  bus: SimulationEventBus
  startConversation: (
    participantA: string,
    participantB: string,
    initiatorId: string,
  ) => ConversationSession
  performPlannedTurn: (input: {
    session: ConversationSession
    actorId: string
    targetId: string
    turnIndex: number
    topicInterestId?: string
    planOptions?: PlanTurnOptions
  }) =>
    | { ok: false; reasons: string[] }
    | {
        ok: true
        project: Project
        session: ConversationSession
        turn: ConversationTurn
        memories: MemoryRecord[]
      }
  stepConversation: (input: {
    session: ConversationSession
    actorId: string
    targetId: string
    turnIndex: number
    planOptions?: PlanTurnOptions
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
  endConversation: (session: ConversationSession, reason: string) => ConversationSession
  snapshot: () => Project
}

export function createSimulationRuntime(initial: Project): SimulationRuntime {
  let project = initial
  const bus = new SimulationEventBus()

  function applyTurnResult(
    session: ConversationSession,
    result: Extract<Awaited<ReturnType<typeof processTurn>>, { ok: true }>,
  ) {
    const act = project.dialogueActs.find(
      (a) => a.id === result.turn.dialogueActId,
    )
    let nextSession = {
      ...result.updatedSession,
      turnIds: [...session.turnIds, result.turn.id],
    }
    if (act?.endsConversation || nextSession.status === 'ended') {
      if (nextSession.status !== 'ended') {
        nextSession = endConversation(nextSession, 'act')
      }
      bus.emit('conversation.ended', { sessionId: session.id, reason: 'act' })
    }
    applyConversationState(project, result.state)
    project.turns.push(result.turn)
    project.memories.push(...result.memories)
    const sessIdx = project.sessions.findIndex((s) => s.id === session.id)
    if (sessIdx >= 0) {
      project.sessions[sessIdx] = nextSession
    } else {
      project.sessions.push(nextSession)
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
    performPlannedTurn(input) {
      const result = processTurn({
        project,
        session: input.session,
        actorId: input.actorId,
        targetId: input.targetId,
        turnIndex: input.turnIndex,
        topicInterestId: input.topicInterestId,
        planOptions: input.planOptions,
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
    stepConversation(input) {
      const result = processTurn({
        project,
        session: input.session,
        actorId: input.actorId,
        targetId: input.targetId,
        turnIndex: input.turnIndex,
        planOptions: input.planOptions,
        bus,
      })
      if (!result.ok) {
        return { ok: false, reasons: result.selection.reasons }
      }
      let session = applyTurnResult(input.session, result)
      const act = project.dialogueActs.find(
        (a) => a.id === result.turn.dialogueActId,
      )
      const sessionEnded =
        act?.endsConversation === true || session.status === 'ended'
      return {
        ok: true,
        project,
        session,
        turns: [result.turn],
        memories: result.memories,
        sessionEnded,
      }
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
    snapshot() {
      return structuredClone(project)
    },
  }
}

/** @deprecated use performPlannedTurn */
export function performInteractionCompat(
  runtime: SimulationRuntime,
  input: {
    session: ConversationSession
    actorId: string
    targetId: string
    turnIndex: number
    planOptions?: PlanTurnOptions
  },
) {
  return runtime.performPlannedTurn(input)
}

export { processTurn } from './loop/processTurn'
export { SimulationEventBus } from './infrastructure/eventBus'
export { buildContext } from './infrastructure/buildContext'