import type { EvalContext } from './conditions'
import type {
  ConversationSession,
  DialogueActDefinition,
  DialogueLine,
  Project,
} from '../schema/entities'

export function effectiveRepetitionPolicy(
  act: DialogueActDefinition,
): 'none' | 'diminishing' | 'cooldown' | 'rule_only' {
  return act.repetitionPolicy ?? 'cooldown'
}

export function actorTurnsSinceLastUse(
  turns: EvalContext['sessionTurns'],
  actorId: string,
  dialogueActId: string,
): number | null {
  if (!turns?.length) return null
  let lastIndex = -1
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i]!
    if (t.actorId === actorId && t.dialogueActId === dialogueActId) lastIndex = i
  }
  if (lastIndex < 0) return null
  let actorTurns = 0
  for (let i = lastIndex + 1; i < turns.length; i++) {
    if (turns[i]!.actorId === actorId) actorTurns++
  }
  return actorTurns
}

export function repetitionBlockReason(
  act: DialogueActDefinition,
  ctx: EvalContext,
): string | null {
  const policy = effectiveRepetitionPolicy(act)
  if (policy === 'none' || policy === 'rule_only') return null

  const turns = ctx.sessionTurns ?? []
  const since = actorTurnsSinceLastUse(turns, ctx.actor.id, act.id)

  if (policy === 'cooldown') {
    if (since === null) return null
    const waitTurns = act.repetitionCooldownTurns
    if (waitTurns == null) {
      return `Already used “${act.name}” in this chat.`
    }
    if (waitTurns <= 0) return null
    if (since < waitTurns) {
      return `Wait ${waitTurns - since} more turn(s) before “${act.name}” again.`
    }
    return null
  }

  return null
}

export function updateSessionRepetition(
  session: ConversationSession,
  act: DialogueActDefinition,
  line: DialogueLine | undefined,
  reactionOutcome?: string,
  planIntent?: string,
): ConversationSession {
  const rep = session.narrative?.repetition ?? {
    actCounts: {},
    lineCounts: {},
    topicCounts: {},
    lastReactionByAct: {},
  }
  const actCounts = { ...rep.actCounts }
  actCounts[act.id] = (actCounts[act.id] ?? 0) + 1
  const lineCounts = { ...rep.lineCounts }
  if (line) {
    lineCounts[line.id] = (lineCounts[line.id] ?? 0) + 1
  }
  const topicCounts = { ...rep.topicCounts }
  for (const tag of [...act.tags, ...(line?.topics ?? [])]) {
    topicCounts[tag] = (topicCounts[tag] ?? 0) + 1
  }
  const lastReactionByAct = { ...rep.lastReactionByAct }
  if (reactionOutcome) {
    lastReactionByAct[act.id] = reactionOutcome
  }

  const recentIntentIds = [
    ...(session.narrative?.recentIntentIds ?? []),
    planIntent ?? act.intent,
  ].slice(-8)

  return {
    ...session,
    narrative: {
      ...session.narrative,
      flags: session.narrative?.flags ?? [],
      lastSpeakerId: undefined,
      currentTopic: line?.topics[0] ?? session.narrative?.currentTopic,
      recentIntentIds,
      repetition: {
        actCounts,
        lineCounts,
        topicCounts,
        lastReactionByAct,
      },
    },
  }
}

export function repetitionPenalty(
  _project: Project,
  session: ConversationSession,
  act: DialogueActDefinition,
): number {
  if (act.repetitionPolicy === 'none') return 0
  const count = session.narrative?.repetition?.actCounts?.[act.id] ?? 0
  if (act.repetitionPolicy === 'cooldown') {
    return count >= (act.repetitionCooldownTurns ?? 0) ? -5 * count : 0
  }
  if (act.repetitionPolicy === 'diminishing') {
    return -2 * Math.max(0, count - 1)
  }
  return 0
}