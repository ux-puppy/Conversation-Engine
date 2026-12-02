import type { DialogueLine, OutcomeTier, Project } from '../schema/entities'
import type { ConditionNode } from '../schema/conditions'
import { evaluateCondition, type EvalContext } from '../engine/conditions'
import { conditionIsEmpty } from '../lib/conditionTree'
import type { PlanTurnResult } from '../planner/planTurn'
import { lastOpponentTurnMeta } from './sessionFlow'

export function renderDialogue(
  text: string,
  ctx: { actorName: string; targetName: string; topic?: string },
): string {
  return text
    .replace(/\{actor_name\}/gi, ctx.actorName)
    .replace(/\{target_name\}/gi, ctx.targetName)
    .replace(/\{topic\}/gi, ctx.topic ?? 'that')
}

export type RetrieveResult = {
  line: DialogueLine
  score: number
  candidates: { lineId: string; score: number }[]
}

export function retrieveDialogueLine(
  project: Project,
  ctx: EvalContext,
  plan: PlanTurnResult,
  tier: OutcomeTier,
  recentLineIds: string[],
  rngPick: () => number,
  reactionOutcome?: string,
): RetrieveResult | undefined {
  const opp = lastOpponentTurnMeta(project, ctx.sessionId!, ctx.actor.id)
  const act = project.dialogueActs.find((a) => a.id === plan.dialogueActId)
  const intent = act?.intent ?? plan.intent

  const enabled = project.dialogueLines.filter((l) => l.enabled)
  const scored: { line: DialogueLine; score: number }[] = []

  for (const line of enabled) {
    if (!line.isFallback) {
      if (line.dialogueActId !== plan.dialogueActId) {
        if (line.intent !== intent) continue
      }
    }
    let score = 0
    if (line.isFallback) {
      score = -100
    }
    if (line.dialogueActId === plan.dialogueActId) score += 4
    if (line.intent === intent) score += 3
    if (line.outcomeTier === tier) score += 2
    if (reactionOutcome && line.reactionOutcome === reactionOutcome) score += 3
    if (
      reactionOutcome &&
      line.reactionOutcome &&
      line.reactionOutcome !== reactionOutcome
    ) {
      continue
    }

    if (opp && line.respondsToIntent) {
      if (line.respondsToIntent === opp.intent) score += 12
      else score -= 8
    } else if (line.respondsToIntent && !opp) {
      score -= 6
    } else if (
      opp &&
      !line.respondsToIntent &&
      (line.intent === 'agree' || line.intent === 'disagree')
    ) {
      const fitsOpponent =
        (line.intent === 'agree' &&
          (opp.intent === 'inform' || opp.intent === 'disagree')) ||
        (line.intent === 'disagree' &&
          (opp.intent === 'inform' || opp.intent === 'agree'))
      if (!fitsOpponent) score -= 10
    }

    if (plan.topicId) {
      const topic = project.interests.find((i) => i.id === plan.topicId)
      const topicTags = topic?.tags ?? []
      const overlap = line.topics.filter(
        (t) => topicTags.includes(t) || t === plan.topicId,
      ).length
      score += overlap * 4
    }

    if (plan.tone && line.tones.includes(plan.tone)) score += 2

    for (const iv of ctx.actor.interestValues) {
      const def = project.interests.find((i) => i.id === iv.interestId)
      if (!def) continue
      if (line.topics.some((t) => def.tags.includes(t))) score += iv.value
    }

    if (line.minFamiliarity != null && (ctx.relationshipAb?.familiarity ?? 0) < line.minFamiliarity) {
      continue
    }

    if (line.conditions && !conditionIsEmpty(line.conditions) && ctx) {
      if (!evaluateCondition(line.conditions as ConditionNode, ctx)) continue
    }

    score -= recentLineIds.filter((id) => id === line.id).length * 5
    if (line.cooldownKey && ctx.sessionNarrative?.repetition?.lineCounts) {
      const used = ctx.sessionNarrative.repetition.lineCounts[line.id] ?? 0
      if (used > 0) score -= used * 6
    }

    if (!line.isFallback || scored.length === 0) {
      scored.push({ line, score })
    }
  }

  if (scored.length === 0) {
    const fallback = enabled.find((l) => l.isFallback)
    if (!fallback) return undefined
    return {
      line: fallback,
      score: 0,
      candidates: [{ lineId: fallback.id, score: 0 }],
    }
  }

  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]!.score
  const tiered = scored.filter((s) => s.score >= best - 2)
  const pick = tiered[Math.floor(rngPick() * tiered.length)]!

  return {
    line: pick.line,
    score: pick.score,
    candidates: scored.slice(0, 6).map((s) => ({
      lineId: s.line.id,
      score: s.score,
    })),
  }
}