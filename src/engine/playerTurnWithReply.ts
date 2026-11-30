import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../schema/entities'
import { applyConversationState } from './applyConversationState'
import { buildEvalContext } from './context'
import { type MutableConversationState } from './effects'
import { pickNpcAction } from './npcReply'
import { resolveTurn } from './resolveTurn'

export type PlayerTurnWithReplyResult =
  | { ok: false; eligibility: { eligible: false; reasons: string[] } }
  | {
      ok: true
      turns: ConversationTurn[]
      memories: MemoryRecord[]
      sessionEnded: boolean
      finalState: MutableConversationState
      updatedSession: ConversationSession
    }

export function resolvePlayerTurnWithNpcReply({
  project,
  session,
  playerId,
  npcId,
  actionId,
  turnIndexStart,
  topicInterestId,
}: {
  project: Project
  session: ConversationSession
  playerId: string
  npcId: string
  actionId: string
  turnIndexStart: number
  topicInterestId?: string
}): PlayerTurnWithReplyResult {
  const playerResult = resolveTurn({
    project,
    session,
    actorId: playerId,
    targetId: npcId,
    actionId,
    turnIndex: turnIndexStart,
    topicInterestId,
  })

  if (!playerResult.ok) return playerResult

  const playerAction = project.actions.find((a) => a.id === actionId)
  const turns = [playerResult.turn]
  const memories = [...playerResult.memories]
  let sessionEnded = playerAction?.endsConversation ?? false
  let finalState = playerResult.state
  let liveSession = playerResult.updatedSession

  if (!sessionEnded) {
    const scratch = structuredClone(project)
    applyConversationState(scratch, playerResult.state)
    scratch.turns.push(playerResult.turn)
    const liveIdx = scratch.sessions.findIndex((s) => s.id === session.id)
    if (liveIdx >= 0) scratch.sessions[liveIdx] = liveSession

    const npcChar = scratch.characters.find((c) => c.id === npcId)
    const playerChar = scratch.characters.find((c) => c.id === playerId)
    if (npcChar && playerChar) {
      const npcCtx = buildEvalContext({
        project: scratch,
        session: liveSession,
        actorId: npcId,
        targetId: playerId,
      })
      const npcActionId = pickNpcAction(
        scratch,
        npcCtx,
        playerResult.turn.actionId,
        session.id,
        turnIndexStart + 1,
      )
      if (npcActionId) {
        const npcResult = resolveTurn({
          project: scratch,
          session: liveSession,
          actorId: npcId,
          targetId: playerId,
          actionId: npcActionId,
          turnIndex: turnIndexStart + 1,
          dialoguePick: {
            lineRole: 'respond',
            respondToActionId: playerResult.turn.actionId,
          },
        })
        if (npcResult.ok) {
          turns.push(npcResult.turn)
          memories.push(...npcResult.memories)
          applyConversationState(scratch, npcResult.state)
          finalState = npcResult.state
          liveSession = npcResult.updatedSession
          const npcAction = scratch.actions.find((a) => a.id === npcActionId)
          if (npcAction?.endsConversation) sessionEnded = true
        }
      }
    }
  }

  return {
    ok: true,
    turns,
    memories,
    sessionEnded,
    finalState,
    updatedSession: liveSession,
  }
}