import type { ConversationSession, Project } from '../schema/entities'
import { sessionTurnsSorted } from './conversationFlow'

export function lastOpponentTurn(
  project: Project,
  session: ConversationSession,
  actorId: string,
) {
  const turns = sessionTurnsSorted(project, session.id)
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i]!
    if (t.actorId !== actorId) return t
  }
  return undefined
}

export function lastOpponentTurnMeta(
  project: Project,
  sessionId: string,
  actorId: string,
) {
  const session = project.sessions.find((s) => s.id === sessionId)
  if (!session) return undefined
  const turn = lastOpponentTurn(project, session, actorId)
  if (!turn) return undefined
  const line = turn.dialogueLineId
    ? project.dialogueLines.find((l) => l.id === turn.dialogueLineId)
    : undefined
  const act = project.dialogueActs.find((a) => a.id === turn.dialogueActId)
  return {
    turn,
    dialogueActId: turn.dialogueActId,
    intent: turn.interpretedIntent ?? act?.intent ?? line?.intent ?? 'inform',
    topics: line?.topics ?? [],
    lineId: line?.id,
  }
}