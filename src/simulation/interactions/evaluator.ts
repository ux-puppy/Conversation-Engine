import type { ActionDefinition, Project } from '../../schema/entities'
import type { InteractionSelectionResult } from '../../schema/turn'
import {
  evaluateEligibility,
  type EvalContext,
} from '../../engine/conditions'
import { listEnabledInteractions } from './database'
import { computeExecutionScore } from './executionScore'

export type EvaluatedInteraction = {
  action: ActionDefinition
  suitability: number
  selection: InteractionSelectionResult
}

export function evaluateInteraction(
  project: Project,
  action: ActionDefinition,
  ctx: EvalContext,
  turnIndex: number,
): EvaluatedInteraction {
  const elig = evaluateEligibility(action, ctx)
  if (!elig.eligible) {
    return {
      action,
      suitability: -Infinity,
      selection: {
        status: 'blocked',
        reasons: elig.reasons,
        chosenId: action.id,
        rankedCandidates: [],
      },
    }
  }
  const exec = computeExecutionScore(
    project,
    ctx,
    action,
    turnIndex,
    ctx.sessionId ?? '',
  )
  const discouraged =
    action.minFamiliarity != null &&
    (ctx.relationshipAb?.familiarity ?? 0) < action.minFamiliarity + 10 &&
    (ctx.relationshipAb?.familiarity ?? 0) >= action.minFamiliarity

  return {
    action,
    suitability: exec.score,
    selection: {
      status: discouraged ? 'discouraged' : 'available',
      reasons: discouraged ? ['Low familiarity for this interaction.'] : [],
      chosenId: action.id,
      rankedCandidates: [{ actionId: action.id, score: exec.score }],
    },
  }
}

export function rankInteractions(
  project: Project,
  ctx: EvalContext,
  turnIndex: number,
): EvaluatedInteraction[] {
  const ranked = listEnabledInteractions(project).map((action) =>
    evaluateInteraction(project, action, ctx, turnIndex),
  )
  ranked.sort((a, b) => b.suitability - a.suitability)
  return ranked
}

export function isInteractionAllowed(
  evaluated: EvaluatedInteraction,
): boolean {
  return evaluated.selection.status !== 'blocked'
}