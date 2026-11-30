import type {
  ConversationSession,
  ConversationTurn,
  Project,
} from '../../schema/entities'
import type { EvalContext } from '../../engine/conditions'
import { ensureRelationships } from '../../engine/effects'
import { defaultSessionNarrative } from '../../engine/narrative'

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
    .map((t) => t.dialogueTemplateId ?? t.dialogue?.templateId)
    .filter((id): id is string => Boolean(id))
}

export function buildContext(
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
    throw new Error('Invalid actor or target for social context.')
  }
  const { ab, ba } = ensureRelationships(project, actorId, targetId)
  const sessionTurns = getSessionTurns(project, session.id)
  const narrative = {
    ...defaultSessionNarrative(),
    ...session.narrative,
  }
  return {
    project,
    actor,
    target,
    relationshipAb: ab,
    relationshipBa: ba,
    actorId,
    targetId,
    lastActionId: lastActionBy(sessionTurns, actorId === session.initiatorId ? targetId : actorId),
    ownLastActionId: lastActionBy(sessionTurns, actorId),
    currentActionId,
    topic,
    sessionId: session.id,
    sessionNarrative: narrative,
    sessionTurns,
    recentTemplateIds: recentTemplateIds(sessionTurns),
  }
}