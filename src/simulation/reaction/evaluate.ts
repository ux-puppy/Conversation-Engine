import { romanticIdentityScoreBonus } from '../../schema/characterIdentity'
import type { ActionDefinition, Project } from '../../schema/entities'
import type { ReactionOutcome, TurnReactionResult } from '../../schema/turn'
import type { EvalContext } from '../../engine/conditions'
import { memoryContextScore } from '../../engine/memory'

function dispositionToOutcome(disposition: number): ReactionOutcome {
  if (disposition >= 70) return 'positive'
  if (disposition <= 30) return 'negative'
  if (disposition >= 45 && disposition <= 55) return 'neutral'
  return 'mixed'
}

export function evaluateReaction(
  project: Project,
  action: ActionDefinition,
  ctx: EvalContext,
  executionScore: number,
): TurnReactionResult {
  const breakdown: TurnReactionResult['breakdown'] = []
  const relBa = ctx.relationshipBa
  const target = ctx.target
  let total = 50
  let weightSum = 0

  const factors: { label: string; value: number; weight: number }[] = [
    {
      label: 'target_to_actor_affinity',
      value: relBa?.affinity ?? 0,
      weight: 1.2,
    },
    {
      label: 'target_to_actor_trust',
      value: relBa?.trust ?? 0,
      weight: 1,
    },
    {
      label: 'target_mood',
      value: target.emotionalState.mood,
      weight: 0.8,
    },
    {
      label: 'delivery_quality',
      value: executionScore - 50,
      weight: 1.5,
    },
    {
      label: 'romantic_compatibility',
      value:
        romanticIdentityScoreBonus(ctx.actor, ctx.target, action.tags, project) *
        10,
      weight: 0.6,
    },
    {
      label: 'target_memories',
      value: memoryContextScore(
        project.memories,
        target.id,
        ctx.actor.id,
        project.settings.componentCaps.memory ?? 6,
      ),
      weight: 1,
    },
  ]

  for (const f of factors) {
    const contribution = (f.value / 2) * f.weight
    weightSum += f.weight
    total += contribution
    breakdown.push({
      component: f.label,
      amount: contribution,
      detail: `weight ${f.weight}`,
    })
  }

  const disposition = Math.max(0, Math.min(100, total))
  return {
    disposition,
    outcome: dispositionToOutcome(disposition),
    breakdown,
  }
}