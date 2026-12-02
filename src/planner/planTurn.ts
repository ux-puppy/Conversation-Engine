import type {
  ConversationSession,
  DialogueActDefinition,
  Project,
} from '../schema/entities'
import type { EvalContext } from '../engine/conditions'
import { evaluateEligibility } from '../engine/conditions'
import { mulberry32, seedFromSession } from '../engine/rng'
import { lastOpponentTurnMeta } from '../dialogue/sessionFlow'

export type PlanTurnDecision = 'continue' | 'changeTopic' | 'end'

export type PlanTurnResult = {
  dialogueActId: string
  intent: string
  topicId?: string
  tone?: string
  decision: PlanTurnDecision
  rankedActIds: { dialogueActId: string; score: number }[]
}

export type PlanTurnOptions = {
  forceDialogueActId?: string
  forceTopicId?: string
}

function opponentJustSpoke(ctx: EvalContext, actorId: string): boolean {
  const opp = lastOpponentTurnMeta(ctx.project, ctx.sessionId!, actorId)
  return Boolean(opp?.turn)
}

function scoreAct(
  project: Project,
  ctx: EvalContext,
  act: DialogueActDefinition,
  opening: boolean,
): number {
  let score = act.baseWeight + act.baseScore
  const elig = evaluateEligibility(act, ctx)
  if (!elig.eligible) return -Infinity

  const identityTags = act.tags
  for (const ta of ctx.actor.traitAssignments) {
    const def = project.traits.find((t) => t.id === ta.traitId && t.enabled)
    if (!def) continue
    for (const m of def.modifiers) {
      const tags = m.appliesToTags ?? []
      if (tags.some((t) => identityTags.includes(t))) {
        score += m.amount * (ta.strength / 5)
      }
    }
  }

  const opp = lastOpponentTurnMeta(project, ctx.sessionId!, ctx.actor.id)
  if (opp) {
    if (act.intent === 'respond' || act.tags.includes('reactive')) score += 20
    if (act.intent === 'agree' && opp.intent === 'inform') score += 8
    if (act.intent === 'agree' && opp.intent === 'disagree') score += 6
    if (
      act.intent === 'agree' &&
      opp.intent !== 'inform' &&
      opp.intent !== 'disagree'
    ) {
      score -= 8
    }
    if (act.intent === 'joke' && opp.intent === 'joke') score += 6
    if (act.intent === 'greet' && opp.intent !== 'greet') score -= 15

    if (opp.intent === 'check_in') {
      if (act.intent === 'respond') score += 14
      if (act.intent === 'disclose') score += 10
      if (act.intent === 'agree' || act.intent === 'disagree') score -= 12
      if (act.intent === 'joke') score -= 6
    }
  } else if (opening) {
    if (act.intent === 'greet' || act.tags.includes('initiative')) score += 25
    if (act.tags.includes('reactive') && !act.tags.includes('initiative')) {
      score -= 10
    }
  }

  if (act.intent === 'end') {
    const turns = ctx.sessionTurns?.length ?? 0
    if (turns < 4) score -= 30
    if ((ctx.actor.emotionalState.socialBattery ?? 80) < 25) score += 15
  }

  if (act.intent === 'change_topic') {
    const recent = ctx.sessionNarrative?.recentIntentIds ?? []
    if (recent.filter((i) => i === act.intent).length >= 2) score -= 12
  }

  return score
}

export function planTurn(
  project: Project,
  session: ConversationSession,
  ctx: EvalContext,
  turnIndex: number,
  options?: PlanTurnOptions,
): PlanTurnResult {
  if (options?.forceDialogueActId) {
    const forced = project.dialogueActs.find(
      (a) => a.id === options.forceDialogueActId,
    )
    if (forced) {
      return {
        dialogueActId: forced.id,
        intent: forced.intent,
        topicId: options.forceTopicId ?? session.narrative?.topicInterestId,
        decision: forced.endsConversation ? 'end' : 'continue',
        rankedActIds: [{ dialogueActId: forced.id, score: 100 }],
      }
    }
  }

  const opening =
    (ctx.sessionTurns ?? []).filter((t) => t.actorId === ctx.actor.id).length === 0
  const respondBias = opponentJustSpoke(ctx, ctx.actor.id)

  const ranked = project.dialogueActs
    .filter((a) => a.enabled)
    .map((act) => ({
      dialogueActId: act.id,
      intent: act.intent,
      score: scoreAct(project, ctx, act, opening),
      act,
    }))
    .filter((r) => r.score > -Infinity)
    .sort((a, b) => b.score - a.score)

  if (ranked.length === 0) {
    const fallback =
      project.dialogueActs.find((a) => a.enabled && a.intent === 'respond') ??
      project.dialogueActs.find((a) => a.enabled)!
    return {
      dialogueActId: fallback.id,
      intent: fallback.intent,
      topicId: session.narrative?.topicInterestId,
      decision: 'continue',
      rankedActIds: [{ dialogueActId: fallback.id, score: 0 }],
    }
  }

  const best = ranked[0]!.score
  const tier = ranked.filter((r) => r.score >= best - 3)
  const rng = mulberry32(seedFromSession(session.id, turnIndex + 5511))
  const pick = tier[Math.floor(rng() * tier.length)]!
  const act = pick.act

  let decision: PlanTurnDecision = 'continue'
  if (act.endsConversation || act.intent === 'end') decision = 'end'
  else if (act.intent === 'change_topic') decision = 'changeTopic'

  let topicId =
    options?.forceTopicId ??
    session.narrative?.topicInterestId ??
    session.narrative?.currentTopic

  if (respondBias && oppIntentTopic(project, ctx)) {
    const opp = lastOpponentTurnMeta(project, session.id, ctx.actor.id)!
    if (opp.topics?.[0]) topicId = topicId ?? opp.topics[0]
  }

  if (!topicId && act.intent === 'ask') {
    const music = project.interests.find((i) => i.tags.includes('music'))
    if (music) topicId = music.id
  }

  const tone =
    act.tags.includes('humor') || act.intent === 'joke'
      ? 'humorous'
      : act.tags.includes('intimate')
        ? 'vulnerable'
        : 'conversational'

  return {
    dialogueActId: act.id,
    intent: act.intent,
    topicId,
    tone,
    decision,
    rankedActIds: ranked.slice(0, 8).map((r) => ({
      dialogueActId: r.dialogueActId,
      score: r.score,
    })),
  }
}

function oppIntentTopic(
  project: Project,
  ctx: EvalContext,
): boolean {
  const opp = lastOpponentTurnMeta(project, ctx.sessionId!, ctx.actor.id)
  return Boolean(opp?.topics?.length)
}