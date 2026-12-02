import { romanticIdentityScoreBonus } from '../../schema/characterIdentity'
import type {
  DialogueActDefinition,
  OutcomeTier,
  Project,
} from '../../schema/entities'
import type { TurnExecutionResult } from '../../schema/turn'
import { evaluateCondition } from '../../engine/conditions'
import type { EvalContext } from '../../engine/conditions'
import { memoryContextScore } from '../../engine/memory'
import { mulberry32, seedFromSession } from '../../engine/rng'
import { repetitionPenalty } from '../../engine/repetition'
import { clampComponent, clampScore, scoreToTier } from '../../engine/tiers'

function traitStrengthScale(strength: number): number {
  return 0.5 + strength / 5
}

function relationshipContextAmount(
  project: Project,
  ctx: EvalContext,
): number {
  const ab = ctx.relationshipAb!
  const ba = ctx.relationshipBa!
  const slice = (r: typeof ab) => (r.trust + r.familiarity) / 20 - 5
  const mode = project.settings.scoringPerspective ?? 'target'
  if (mode === 'actor') return slice(ab)
  if (mode === 'blend') return (slice(ab) + slice(ba)) / 2
  return slice(ba)
}

export function computeExecutionScore(
  project: Project,
  ctx: EvalContext,
  action: DialogueActDefinition,
  turnIndex: number,
  sessionId: string,
  riskPenalty = 0,
): TurnExecutionResult {
  const caps = project.settings.componentCaps
  const breakdown: TurnExecutionResult['breakdown'] = []
  let score = 50

  const base = clampComponent(action.baseScore, caps.actionBase)
  score += base
  breakdown.push({ component: 'actionBase', amount: base })

  let prefPart = 0
  if (action.targetPreferenceId) {
    const pv = ctx.target.socialPreferenceValues.find(
      (p) => p.preferenceId === action.targetPreferenceId,
    )
    if (pv) prefPart = pv.value * 3
  }
  let interestPart = 0
  if (action.tags.length) {
    const topicId = ctx.sessionNarrative?.topicInterestId
    if (topicId) {
      const iv = ctx.target.interestValues.find((x) => x.interestId === topicId)
      if (iv) interestPart = iv.value * 3
    } else {
      const matches = ctx.target.interestValues.filter((iv) => {
        const def = project.interests.find((i) => i.id === iv.interestId)
        return def?.tags.some((t) => action.tags.includes(t))
      })
      if (matches.length) {
        interestPart =
          (matches.reduce((s, m) => s + m.value, 0) / matches.length) * 3
      }
    }
  }
  const identityPart = romanticIdentityScoreBonus(
    ctx.actor,
    ctx.target,
    action.tags,
    project,
  )
  const prefMatch = clampComponent(
    prefPart + interestPart + identityPart,
    caps.preferenceMatch,
  )
  score += prefMatch
  if (prefMatch !== 0) {
    breakdown.push({ component: 'preferenceMatch', amount: prefMatch })
  }

  let skillMod = 0
  if (action.requiredSkillId) {
    const sk = ctx.actor.skillLevels.find(
      (s) => s.skillId === action.requiredSkillId,
    )
    if (sk) {
      skillMod = clampComponent((sk.level - 2) * 3, caps.relevantSkill)
    }
  }
  for (const skDef of project.skills) {
    if (!skDef.enabled) continue
    const tags = skDef.applicableActionTags ?? []
    if (tags.length && !tags.some((t) => action.tags.includes(t))) continue
    const sk = ctx.actor.skillLevels.find((s) => s.skillId === skDef.id)
    if (!sk || sk.level < (skDef.minEffectiveLevel ?? 1)) continue
    const max = skDef.deliveryMaxBonus ?? 12
    const ratio = sk.level / (skDef.scaleMax || 5)
    const bonus = clampComponent(ratio * max, max)
    skillMod += bonus
    breakdown.push({ component: 'deliveryBonus', amount: bonus, detail: skDef.name })
  }
  skillMod = clampComponent(skillMod, caps.relevantSkill)
  score += skillMod
  if (skillMod !== 0) {
    breakdown.push({ component: 'relevantSkill', amount: skillMod })
  }

  const relCtx = clampComponent(
    relationshipContextAmount(project, ctx),
    caps.relationshipContext,
  )
  score += relCtx
  if (relCtx !== 0) {
    breakdown.push({ component: 'relationshipContext', amount: relCtx })
  }

  const emo = clampComponent(
    (ctx.target.emotionalState.mood +
      ctx.target.emotionalState.happiness * 0.5) /
      15,
    caps.emotionalState,
  )
  score += emo
  if (emo !== 0) {
    breakdown.push({ component: 'emotionalState', amount: emo })
  }

  const memScore = clampComponent(
    memoryContextScore(
      project.memories,
      ctx.target.id,
      ctx.actor.id,
      caps.memory ?? 6,
    ),
    caps.memory ?? 6,
  )
  score += memScore
  if (memScore !== 0) {
    breakdown.push({ component: 'memory', amount: memScore })
  }

  let traitRule = 0
  for (const ta of ctx.actor.traitAssignments) {
    const def = project.traits.find((t) => t.id === ta.traitId && t.enabled)
    if (!def) continue
    for (const m of def.modifiers) {
      const tags = m.appliesToTags ?? []
      if (tags.length && !tags.some((t) => action.tags.includes(t))) continue
      traitRule += m.amount * traitStrengthScale(ta.strength)
    }
  }
  traitRule = clampComponent(traitRule, caps.traitRuleModifiers)
  score += traitRule
  if (traitRule !== 0) {
    breakdown.push({ component: 'traitRuleModifiers', amount: traitRule })
  }

  if (riskPenalty !== 0) {
    const pen = clampComponent(-Math.abs(riskPenalty), caps.riskPenalty ?? 15)
    score += pen
    breakdown.push({ component: 'riskPenalty', amount: pen })
  }

  const session = ctx.sessionId
    ? ctx.project.sessions.find((s) => s.id === ctx.sessionId)
    : undefined
  if (session) {
    const repPen = repetitionPenalty(ctx.project, session, action)
    if (repPen !== 0) {
      const pen = clampComponent(repPen, caps.riskPenalty ?? 15)
      score += pen
      breakdown.push({ component: 'repetitionPenalty', amount: pen })
    }
  }

  if (
    action.eligibility.type === 'group' &&
    action.eligibility.children.length > 0 &&
    !evaluateCondition(action.eligibility, ctx)
  ) {
    score -= 5
    breakdown.push({ component: 'eligibilitySoft', amount: -5 })
  }

  if (!project.settings.deterministicMode) {
    const rng = mulberry32(seedFromSession(sessionId, turnIndex))
    let variance =
      Math.round((rng() * 2 - 1) * caps.randomVariance * 10) / 10
    variance = clampComponent(variance, caps.randomVariance)
    score += variance
    breakdown.push({ component: 'randomVariance', amount: variance })
  }

  score = clampScore(score)
  const outcomeTier: OutcomeTier = scoreToTier(score, project)

  return { score, outcomeTier, breakdown }
}