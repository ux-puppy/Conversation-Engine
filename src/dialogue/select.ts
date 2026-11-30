import type { DialogueTemplate, OutcomeTier } from '../schema/entities'
import type { ConditionNode } from '../schema/conditions'
import { evaluateCondition, type EvalContext } from '../engine/conditions'
import { conditionIsEmpty } from '../lib/conditionTree'

export function renderDialogue(
  text: string,
  ctx: { actorName: string; targetName: string; topic?: string },
): string {
  return text
    .replace(/\{actor_name\}/gi, ctx.actorName)
    .replace(/\{target_name\}/gi, ctx.targetName)
    .replace(/\{topic\}/gi, ctx.topic ?? 'that')
}

export type DialoguePickContext = {
  lineRole?: 'perform' | 'respond'
  respondToActionId?: string
}

type SelectOptions = {
  pick?: DialoguePickContext
  evalCtx?: EvalContext
  recentTemplateIds?: string[]
  reactionOutcome?: string
}

export function selectDialogueTemplate(
  templates: DialogueTemplate[],
  speakerActionId: string,
  tier: OutcomeTier,
  actionTags: string[],
  rng: () => number,
  options: SelectOptions | DialoguePickContext = {},
): DialogueTemplate | undefined {
  const pick: DialoguePickContext =
    'lineRole' in options || 'respondToActionId' in options
      ? (options as DialoguePickContext)
      : (options as SelectOptions).pick ?? {}
  const evalCtx = (options as SelectOptions).evalCtx
  const recentTemplateIds = (options as SelectOptions).recentTemplateIds ?? []
  const reactionOutcome = (options as SelectOptions).reactionOutcome

  const lineRole = pick.lineRole ?? 'perform'
  const enabled = templates.filter((t) => t.enabled)
  const roleFiltered = enabled.filter(
    (t) => (t.lineRole ?? 'perform') === lineRole,
  )

  const passesSpeakerConditions = (t: DialogueTemplate) => {
    if (!evalCtx || !t.conditions || conditionIsEmpty(t.conditions))
      return true
    return evaluateCondition(t.conditions as ConditionNode, evalCtx)
  }

  const scoreTemplate = (t: DialogueTemplate, mode: 'strict' | 'relaxed') => {
    let score = 0
    if (reactionOutcome && t.reactionOutcome && t.reactionOutcome !== reactionOutcome) {
      return -999
    }
    if (reactionOutcome && t.reactionOutcome === reactionOutcome) score += 3
    if (t.outcomeTier === tier) score += 2
    score -= recentTemplateIds.filter((id) => id === t.id).length * 3
    score += t.tags.filter((tag) => actionTags.includes(tag)).length
    if (
      !t.conditions ||
      conditionIsEmpty(t.conditions) ||
      !evalCtx
    ) {
      // generic
    } else if (evaluateCondition(t.conditions as ConditionNode, evalCtx)) {
      score += 2
    } else {
      return -999
    }

    if (lineRole === 'perform') {
      if (t.actionId === speakerActionId) score += 2
      if (t.actionId === undefined) score += 0
      else if (t.actionId !== speakerActionId && mode === 'strict') return -999
    } else if (lineRole === 'respond') {
      const trigger = pick.respondToActionId
      const matchesTrigger =
        !trigger ||
        t.respondsToActionId === trigger ||
        t.respondsToActionId === undefined
      const matchesSpeaker =
        !t.actionId || t.actionId === speakerActionId
      if (mode === 'strict') {
        if (!matchesTrigger || !matchesSpeaker) return -999
        if (
          trigger &&
          t.respondsToActionId === trigger &&
          t.actionId === speakerActionId
        )
          score += 5
        else if (trigger && t.respondsToActionId === trigger) score += 3
        else if (t.actionId === speakerActionId) score += 2
      } else {
        if (t.respondsToActionId === trigger) score += 3
        else if (t.respondsToActionId === undefined) score += 1
        if (t.actionId === speakerActionId) score += 2
        else if (!t.actionId) score += 0
      }
    }
    return score
  }

  const pickFrom = (
    pool: DialogueTemplate[],
    mode: 'strict' | 'relaxed',
  ): DialogueTemplate | undefined => {
    const candidates = pool.filter(
      (t) => !t.isFallback && passesSpeakerConditions(t),
    )
    const scored = candidates
      .map((t) => ({ t, score: scoreTemplate(t, mode) }))
      .filter((s) => s.score > -100)
    if (scored.length === 0) return undefined
    scored.sort((a, b) => b.score - a.score)
    const best = scored[0]!.score
    const top = scored.filter((s) => s.score === best).map((s) => s.t)
    return top[Math.floor(rng() * top.length)]
  }

  let template = pickFrom(roleFiltered, 'strict')
  if (!template && lineRole === 'respond' && pick.respondToActionId) {
    template = pickFrom(roleFiltered, 'relaxed')
  }
  if (!template && lineRole === 'respond' && pick.respondToActionId) {
    template = selectDialogueTemplate(
      templates,
      speakerActionId,
      tier,
      actionTags,
      rng,
      { lineRole: 'perform', evalCtx, recentTemplateIds },
    )
  }
  if (template) return template

  const fallback = roleFiltered.find(
    (t) =>
      t.isFallback &&
      (lineRole === 'perform' ||
        !pick.respondToActionId ||
        t.respondsToActionId === undefined),
  )
  if (fallback) return fallback

  return roleFiltered.find((t) => t.isFallback)
}