import type { DialogueActDefinition, OutcomeTier, Project, StateEffect } from '../../schema/entities'
import type { TurnReactionResult, TurnResolutionResult } from '../../schema/turn'
import type { EvalContext } from '../../engine/conditions'
import {
  applyEffects,
  type MutableConversationState,
} from '../../engine/effects'

function filterEffectsForTier(
  effects: StateEffect[],
  tier: OutcomeTier,
  reaction: TurnReactionResult,
): StateEffect[] {
  return effects.filter((eff) => {
    if (eff.outcomeTiers?.length && !eff.outcomeTiers.includes(tier)) {
      return false
    }
    if (eff.reactionOutcome && eff.reactionOutcome !== reaction.outcome) {
      return false
    }
    return true
  })
}

export function resolveOutcome(
  project: Project,
  act: DialogueActDefinition,
  tier: OutcomeTier,
  reaction: TurnReactionResult,
  state: MutableConversationState,
  _ctx: EvalContext,
): TurnResolutionResult {
  const effects = filterEffectsForTier(act.effects, tier, reaction)
  const success =
    reaction.outcome === 'positive' ||
    reaction.outcome === 'neutral' ||
    reaction.outcome === 'mixed'

  const stateChanges = applyEffects(state, effects, project)
  const effectResolutions = stateChanges.map((ch) => ({
    who: ch.who,
    field: ch.field,
    baseDelta: ch.after - ch.before,
    finalDelta: ch.after - ch.before,
    before: ch.before,
    after: ch.after,
  }))

  return {
    success,
    effectResolutions,
    stateChanges,
  }
}