import { getCharacterConversationTags } from '../../schema/characterIdentity'
import type { Project } from '../../schema/entities'
import type { EvalContext } from '../../engine/conditions'
import { evaluateEligibility } from '../../engine/conditions'
import { mulberry32, seedFromSession } from '../../engine/rng'
import {
  actionFollowsTrigger,
  hasRespondDialogueFor,
} from '../../dialogue/conversationFlow'
import { rankInteractions } from '../interactions/evaluator'

const REACTIVE_TAG_BONUS = 8

/** First line of a chat — greetings and other initiative-only moves. */
export function selectOpeningInteractionForCharacter(
  project: Project,
  ctx: EvalContext,
  sessionId: string,
  turnIndex: number,
): string | null {
  const ranked = rankInteractions(project, ctx, turnIndex).filter((r) =>
    evaluateEligibility(r.action, ctx).eligible,
  )
  const opening = ranked.filter((r) => r.action.tags.includes('initiative'))
  if (opening.length === 0) {
    return selectInteractionForCharacter(
      project,
      ctx,
      sessionId,
      turnIndex,
      undefined,
    )
  }
  opening.sort((a, b) => b.suitability - a.suitability)
  const best = opening[0]!.suitability
  const tier = opening.filter((r) => r.suitability >= best - 2)
  const rng = mulberry32(seedFromSession(sessionId, turnIndex + 4242))
  return tier[Math.floor(rng() * tier.length)]!.action.id
}

export function selectInteractionForCharacter(
  project: Project,
  ctx: EvalContext,
  sessionId: string,
  turnIndex: number,
  lastOtherActionId?: string,
): string | null {
  const ranked = rankInteractions(project, ctx, turnIndex).filter((r) =>
    evaluateEligibility(r.action, ctx).eligible,
  )
  if (ranked.length === 0) return null

  const last = lastOtherActionId
    ? project.actions.find((a) => a.id === lastOtherActionId)
    : undefined

  const npcTurns = (ctx.sessionTurns ?? []).filter(
    (t) => t.actorId === ctx.actor.id,
  ).length
  const drained =
    ctx.actor.emotionalState.socialBattery < 30 ||
    ctx.actor.emotionalState.energy < 25 ||
    ctx.actor.emotionalState.mood < -15

  const scored: { id: string; score: number }[] = []

  for (const row of ranked) {
    const action = row.action
    if (action.endsConversation && npcTurns < 2) continue

    let score = row.suitability
    if (action.endsConversation && drained) score += 14
    else if (action.endsConversation) score -= 3
    if (action.tags.includes('reactive')) score += REACTIVE_TAG_BONUS

    const identityTags = getCharacterConversationTags(ctx.actor, ctx.project)
    score += action.tags.filter((t) => identityTags.includes(t)).length * 3

    if (last) {
      const sharedTags = action.tags.filter((t) => last.tags.includes(t))
      score += sharedTags.length * 4
      if (action.id === last.id) score -= 4
      if (actionFollowsTrigger(action, last.id)) score += 28
      if (hasRespondDialogueFor(project, action.id, last.id)) score += 14
      if (
        action.tags.includes('initiative') &&
        !action.tags.includes('reactive') &&
        !actionFollowsTrigger(action, last.id)
      ) {
        score -= 18
      }
    }

    scored.push({ id: action.id, score })
  }

  if (scored.length === 0) return ranked[0]?.action.id ?? null

  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]!.score
  const tier = scored.filter((c) => c.score >= best - 2)
  const rng = mulberry32(seedFromSession(sessionId, turnIndex + 9001))
  return tier[Math.floor(rng() * tier.length)]!.id
}