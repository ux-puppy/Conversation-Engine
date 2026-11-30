import type {
  ConversationSession,
  ConversationTurn,
  Project,
} from '../schema/entities'
import type { EvalContext } from './conditions'
import { ensureRelationships } from './effects'
import { defaultSessionNarrative } from './narrative'

export type BuildEvalContextInput = {
  project: Project
  session: ConversationSession
  actorId: string
  targetId: string
  currentActionId?: string
  topic?: string
}

export function getSessionTurns(
  project: Project,
  sessionId: string,
): ConversationTurn[] {
  return project.turns
    .filter((t) => t.sessionId === sessionId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}

function lastActionBy(
  turns: ConversationTurn[],
  actorId: string,
): string | undefined {
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i]!.actorId === actorId) return turns[i]!.actionId
  }
  return undefined
}

export function recentTemplateIds(
  turns: ConversationTurn[],
  limit = 6,
): string[] {
  return turns
    .slice(-limit)
    .map((t) => t.dialogueTemplateId)
    .filter((id): id is string => Boolean(id))
}

export function buildEvalContext(
  input: BuildEvalContextInput,
): EvalContext & {
  actorId: string
  targetId: string
  ownLastActionId?: string
  recentTemplateIds: string[]
} {
  const { project, session, actorId, targetId, currentActionId, topic } =
    input
  const actor = project.characters.find((c) => c.id === actorId)
  const target = project.characters.find((c) => c.id === targetId)
  if (!actor || !target) {
    throw new Error('Invalid participants')
  }
  const rels = ensureRelationships(project, actorId, targetId)
  const sessionTurns = getSessionTurns(project, session.id)
  const lastOther = lastActionBy(sessionTurns, targetId)
  const ownLast = lastActionBy(sessionTurns, actorId)

  return {
    project,
    actor: structuredClone(actor),
    target: structuredClone(target),
    relationshipAb: structuredClone(rels.ab),
    relationshipBa: structuredClone(rels.ba),
    lastActionId: lastOther,
    ownLastActionId: ownLast,
    currentActionId,
    topic,
    sessionId: session.id,
    sessionNarrative: session.narrative ?? defaultSessionNarrative(),
    sessionTurns,
    actorId,
    targetId,
    recentTemplateIds: recentTemplateIds(sessionTurns),
  }
}