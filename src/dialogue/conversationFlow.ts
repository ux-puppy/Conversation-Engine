import type {
  ActionDefinition,
  ConversationSession,
  Project,
} from '../schema/entities'
import type { DialoguePickContext } from './select'

export function sessionTurnsSorted(project: Project, sessionId: string) {
  return project.turns
  .filter((t) => t.sessionId === sessionId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}

export function lastTurnBefore(
  project: Project,
  sessionId: string,
  beforeCount: number,
): (typeof project.turns)[number] | undefined {
  const turns = sessionTurnsSorted(project, sessionId)
  if (beforeCount <= 0) return turns[turns.length - 1]
  return turns[beforeCount - 1]
}

/** Last line spoken by the other participant in this session. */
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

export function followsTag(actionId: string): string {
  return `follows:${actionId}`
}

export function actionFollowsTrigger(
  action: ActionDefinition,
  triggerActionId: string,
): boolean {
  return action.tags.includes(followsTag(triggerActionId))
}

export function hasRespondDialogueFor(
  project: Project,
  speakerActionId: string,
  triggerActionId: string,
): boolean {
  return project.dialogueTemplates.some(
    (d) =>
      d.enabled &&
      !d.isFallback &&
      d.lineRole === 'respond' &&
      d.respondsToActionId === triggerActionId &&
      (!d.actionId || d.actionId === speakerActionId),
  )
}

/** Pick perform vs respond dialogue for this turn. */
export function inferDialoguePick(
  project: Project,
  session: ConversationSession,
  actorId: string,
  explicit?: DialoguePickContext,
): DialoguePickContext {
  if (explicit?.lineRole) return explicit
  const opponent = lastOpponentTurn(project, session, actorId)
  if (!opponent) return { lineRole: 'perform' }
  return {
    lineRole: 'respond',
    respondToActionId: opponent.actionId,
  }
}

export function rankReplyActions(
  project: Project,
  actions: ActionDefinition[],
  triggerActionId: string | null,
): { reply: ActionDefinition[]; other: ActionDefinition[] } {
  if (!triggerActionId) {
    return { reply: [], other: actions }
  }
  const trigger = project.actions.find((a) => a.id === triggerActionId)
  const reply: ActionDefinition[] = []
  const other: ActionDefinition[] = []
  for (const action of actions) {
    let score = 0
    if (actionFollowsTrigger(action, triggerActionId)) score += 30
    if (action.tags.includes('reactive')) score += 8
    if (hasRespondDialogueFor(project, action.id, triggerActionId)) {
      score += 15
    }
    if (trigger && action.tags.some((t) => trigger.tags.includes(t))) {
      score += 6
    }
    if (
      action.tags.includes('initiative') &&
      !action.tags.includes('reactive') &&
      !actionFollowsTrigger(action, triggerActionId)
    ) {
      score -= 12
    }
    if (score > 0) reply.push(action)
    else other.push(action)
  }
  reply.sort((a, b) => b.sortOrder - a.sortOrder || a.name.localeCompare(b.name))
  return { reply, other }
}