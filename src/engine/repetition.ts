import type { EvalContext } from './conditions'
import type { ActionDefinition, ConversationSession, Project } from '../schema/entities'

export function effectiveRepetitionPolicy(
  action: ActionDefinition,
): 'none' | 'diminishing' | 'cooldown' | 'rule_only' {
  return action.repetitionPolicy ?? 'cooldown'
}

/** Actor-owned turns after the last time they used this action in the session. */
export function actorTurnsSinceLastUse(
  turns: EvalContext['sessionTurns'],
  actorId: string,
  actionId: string,
): number | null {
  if (!turns?.length) return null
  let lastIndex = -1
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i]!
    if (t.actorId === actorId && t.actionId === actionId) lastIndex = i
  }
  if (lastIndex < 0) return null
  let actorTurns = 0
  for (let i = lastIndex + 1; i < turns.length; i++) {
    if (turns[i]!.actorId === actorId) actorTurns++
  }
  return actorTurns
}

export function repetitionBlockReason(
  action: ActionDefinition,
  ctx: EvalContext,
): string | null {
  const policy = effectiveRepetitionPolicy(action)
  if (policy === 'none' || policy === 'rule_only') return null

  if (
    ctx.ownLastActionId &&
    ctx.ownLastActionId === action.id &&
    ctx.currentActionId === action.id
  ) {
    return `You already used “${action.name}” on your last turn.`
  }

  const turns = ctx.sessionTurns ?? []
  const since = actorTurnsSinceLastUse(turns, ctx.actor.id, action.id)

  if (policy === 'cooldown') {
    if (since === null) return null
    const waitTurns = action.repetitionCooldownTurns
    if (waitTurns == null) {
      return `You already used “${action.name}” in this chat.`
    }
    if (waitTurns <= 0) return null
    if (since < waitTurns) {
      return `Wait ${waitTurns - since} more of your turn(s) before using “${action.name}” again.`
    }
    return null
  }

  return null
}

export function updateSessionRepetition(
  session: ConversationSession,
  action: ActionDefinition,
  reactionOutcome?: string,
): ConversationSession {
  const rep = session.narrative?.repetition ?? {
    actionCounts: {},
    topicCounts: {},
    lastReactionByAction: {},
  }
  const actionCounts = { ...rep.actionCounts }
  actionCounts[action.id] = (actionCounts[action.id] ?? 0) + 1
  const topicCounts = { ...rep.topicCounts }
  for (const tag of action.tags) {
    topicCounts[tag] = (topicCounts[tag] ?? 0) + 1
  }
  const lastReactionByAction = { ...rep.lastReactionByAction }
  if (reactionOutcome) {
    lastReactionByAction[action.id] = reactionOutcome
  }
  return {
    ...session,
    narrative: {
      ...session.narrative,
      flags: session.narrative?.flags ?? [],
      repetition: {
        actionCounts,
        topicCounts,
        lastReactionByAction,
      },
    },
  }
}

export function repetitionPenalty(
  _project: Project,
  session: ConversationSession,
  action: ActionDefinition,
): number {
  if (action.repetitionPolicy === 'none') return 0
  const count =
    session.narrative?.repetition?.actionCounts?.[action.id] ?? 0
  if (action.repetitionPolicy === 'cooldown') {
    return count >= (action.repetitionCooldownTurns ?? 0) ? -5 * count : 0
  }
  if (action.repetitionPolicy === 'diminishing') {
    return -2 * Math.max(0, count - 1)
  }
  return 0
}