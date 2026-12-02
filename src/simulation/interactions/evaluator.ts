import type { DialogueActDefinition, Project } from '../../schema/entities'
import type { InteractionSelectionResult } from '../../schema/turn'
import {
  evaluateEligibility,
  type EvalContext,
} from '../../engine/conditions'
import { listEnabledInteractions } from './database'
import { computeExecutionScore } from './executionScore'

export type EvaluatedInteraction = {
  act: DialogueActDefinition
  suitability: number
  selection: InteractionSelectionResult
}

export function evaluateInteraction(
  project: Project,
  act: DialogueActDefinition,
  ctx: EvalContext,
  turnIndex: number,
): EvaluatedInteraction {
  const elig = evaluateEligibility(act, ctx)
  if (!elig.eligible) {
    return {
      act,
      suitability: -Infinity,
      selection: {
        status: 'blocked',
        reasons: elig.reasons,
        chosenId: act.id,
        rankedCandidates: [],
      },
    }
  }
  const exec = computeExecutionScore(
    project,
    ctx,
    act,
    turnIndex,
    ctx.sessionId ?? '',
  )
  const discouraged =
    act.minFamiliarity != null &&
    (ctx.relationshipAb?.familiarity ?? 0) < act.minFamiliarity + 10 &&
    (ctx.relationshipAb?.familiarity ?? 0) >= act.minFamiliarity

  return {
    act,
    suitability: exec.score,
    selection: {
      status: discouraged ? 'discouraged' : 'available',
      reasons: discouraged ? ['Low familiarity for this act.'] : [],
      chosenId: act.id,
      rankedCandidates: [{ actionId: act.id, score: exec.score }],
    },
  }
}

export function rankInteractions(
  project: Project,
  ctx: EvalContext,
  turnIndex: number,
): EvaluatedInteraction[] {
  const ranked = listEnabledInteractions(project).map((act) =>
    evaluateInteraction(project, act, ctx, turnIndex),
  )
  ranked.sort((a, b) => b.suitability - a.suitability)
  return ranked
}

export function isInteractionAllowed(
  evaluated: EvaluatedInteraction,
): boolean {
  return evaluated.selection.status !== 'blocked'
}