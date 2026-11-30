import { newId } from '../schema/ids'
import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../schema/entities'
import {
  selectDialogueTemplate,
  renderDialogue,
  type DialoguePickContext,
} from '../dialogue/select'
import { evaluateCondition, evaluateEligibility } from './conditions'
import { buildEvalContext } from './context'
import {
  applyActionNarrative,
  applyRuleNarrative,
  defaultSessionNarrative,
} from './narrative'
import { memoryContextScore } from './memory'
import { resolveTopicLabel } from './topic'
import type { Relationship } from '../schema/entities'
import { applyEffects, type MutableConversationState } from './effects'
import { mulberry32, seedFromSession } from './rng'
import { clampComponent, clampScore, scoreToTier } from './tiers'

export type TurnInput = {
  project: Project
  session: ConversationSession
  actorId: string
  targetId: string
  actionId: string
  turnIndex: number
  topicInterestId?: string
  dialoguePick?: DialoguePickContext
}

const SCORE_COMPONENTS = new Set([
  'actionBase',
  'preferenceMatch',
  'relevantSkill',
  'relationshipContext',
  'emotionalState',
  'traitRuleModifiers',
  'ruleModifiers',
  'memory',
  'randomVariance',
])

function addScoreComponent(
  adj: Record<string, number>,
  component: string,
  amount: number,
) {
  const key = SCORE_COMPONENTS.has(component) ? component : 'ruleModifiers'
  adj[key] = (adj[key] ?? 0) + amount
}

function relationshipContextAmount(
  project: Project,
  ab: Relationship,
  ba: Relationship,
): number {
  const slice = (r: Relationship) => (r.trust + r.familiarity) / 20 - 5
  const mode = project.settings.scoringPerspective ?? 'target'
  if (mode === 'actor') return slice(ab)
  if (mode === 'blend') return (slice(ab) + slice(ba)) / 2
  return slice(ba)
}

export type TurnResult =
  | {
      ok: false
      eligibility: { eligible: false; reasons: string[] }
    }
  | {
      ok: true
      turn: ConversationTurn
      state: MutableConversationState
      memories: MemoryRecord[]
      updatedSession: ConversationSession
    }

export function resolveTurn(input: TurnInput): TurnResult {
  const {
    project,
    session,
    actorId,
    targetId,
    actionId,
    turnIndex,
    topicInterestId,
    dialoguePick,
  } = input
  const action = project.actions.find((a) => a.id === actionId)
  const actor = project.characters.find((c) => c.id === actorId)
  const target = project.characters.find((c) => c.id === targetId)
  if (!action || !actor || !target) {
    return {
      ok: false,
      eligibility: { eligible: false, reasons: ['Invalid participants or action.'] },
    }
  }

  let workingSession: ConversationSession = {
    ...session,
    narrative: session.narrative ?? defaultSessionNarrative(),
  }
  if (topicInterestId) {
    workingSession = {
      ...workingSession,
      narrative: {
        ...workingSession.narrative,
        topicInterestId,
      },
    }
  }

  const topicLabel = resolveTopicLabel(project, workingSession, action)
  const evalCtx = buildEvalContext({
    project,
    session: workingSession,
    actorId,
    targetId,
    currentActionId: actionId,
    topic: topicLabel,
  })

  const elig = evaluateEligibility(action, evalCtx)
  if (!elig.eligible) {
    return { ok: false, eligibility: elig }
  }

  const caps = project.settings.componentCaps
  const breakdown: ConversationTurn['scoreBreakdown'] = []
  let score = 50

  const base = clampComponent(action.baseScore, caps.actionBase)
  score += base
  breakdown.push({ component: 'actionBase', amount: base })

  let prefPart = 0
  if (action.targetPreferenceId) {
    const pv = evalCtx.target.socialPreferenceValues.find(
      (p) => p.preferenceId === action.targetPreferenceId,
    )
    if (pv) prefPart = pv.value * 3
  }
  let interestPart = 0
  if (action.tags.length) {
    const matches = evalCtx.target.interestValues.filter((iv) => {
      const def = project.interests.find((i) => i.id === iv.interestId)
      return def?.tags.some((t) => action.tags.includes(t))
    })
    if (topicInterestId) {
      const iv = evalCtx.target.interestValues.find(
        (x) => x.interestId === topicInterestId,
      )
      if (iv) interestPart = iv.value * 3
    } else if (matches.length) {
      interestPart =
        (matches.reduce((s, m) => s + m.value, 0) / matches.length) * 3
    }
  }
  const prefMatch = clampComponent(prefPart + interestPart, caps.preferenceMatch)
  score += prefMatch
  breakdown.push({
    component: 'preferenceMatch',
    amount: prefMatch,
    detail: action.targetPreferenceId ?? action.tags.join(', '),
  })

  let skillMod = 0
  if (action.requiredSkillId) {
    const sk = evalCtx.actor.skillLevels.find(
      (s) => s.skillId === action.requiredSkillId,
    )
    if (sk) {
      skillMod = clampComponent((sk.level - 2) * 3, caps.relevantSkill)
    }
  }
  score += skillMod
  breakdown.push({ component: 'relevantSkill', amount: skillMod })

  const relCtx = clampComponent(
    relationshipContextAmount(
      project,
      evalCtx.relationshipAb!,
      evalCtx.relationshipBa!,
    ),
    caps.relationshipContext,
  )
  score += relCtx
  breakdown.push({ component: 'relationshipContext', amount: relCtx })

  const emo = clampComponent(
    evalCtx.target.emotionalState.mood / 15,
    caps.emotionalState,
  )
  score += emo
  breakdown.push({ component: 'emotionalState', amount: emo })

  const memScore = clampComponent(
    memoryContextScore(
      project.memories,
      evalCtx.target.id,
      evalCtx.actor.id,
      caps.memory ?? 6,
    ),
    caps.memory ?? 6,
  )
  score += memScore
  if (memScore !== 0) {
    breakdown.push({ component: 'memory', amount: memScore })
  }

  const componentAdj: Record<string, number> = {}
  for (const ta of evalCtx.actor.traitAssignments) {
    const def = project.traits.find((t) => t.id === ta.traitId && t.enabled)
    if (!def) continue
    for (const m of def.modifiers) {
      const tags = m.appliesToTags ?? []
      if (tags.length && !tags.some((t) => action.tags.includes(t))) continue
      addScoreComponent(componentAdj, m.component, m.amount)
    }
  }

  const matchedRules: string[] = []
  const ruleEffects = [...action.effects]
  const turnRules = [...project.rules]
    .filter((r) => r.enabled && r.scope === 'turn')
    .sort((a, b) => a.priority - b.priority)

  for (const rule of turnRules) {
    if (evaluateCondition(rule.conditions, evalCtx)) {
      matchedRules.push(rule.id)
      for (const sm of rule.scoreModifiers) {
        addScoreComponent(componentAdj, sm.component, sm.amount)
      }
      ruleEffects.push(...rule.effects)
    }
  }

  const traitRule = clampComponent(
    componentAdj.traitRuleModifiers ?? 0,
    caps.traitRuleModifiers,
  )
  score += traitRule
  if (traitRule) {
    breakdown.push({ component: 'traitRuleModifiers', amount: traitRule })
  }
  const ruleMod = clampComponent(
    componentAdj.ruleModifiers ?? 0,
    caps.ruleModifiers ?? 10,
  )
  score += ruleMod
  if (ruleMod) {
    breakdown.push({ component: 'ruleModifiers', amount: ruleMod })
  }

  let variance = 0
  if (!project.settings.deterministicMode) {
    const rng = mulberry32(seedFromSession(session.id, turnIndex))
    variance =
      Math.round((rng() * 2 - 1) * caps.randomVariance * 10) / 10
    variance = clampComponent(variance, caps.randomVariance)
    score += variance
    breakdown.push({ component: 'randomVariance', amount: variance })
  }

  score = clampScore(score)
  const tier = scoreToTier(score, project)

  const rngPick = mulberry32(seedFromSession(session.id, turnIndex + 1000))
  const template = selectDialogueTemplate(
    project.dialogueTemplates,
    actionId,
    tier,
    action.tags,
    rngPick,
    {
      pick: dialoguePick,
      evalCtx,
      recentTemplateIds: evalCtx.recentTemplateIds,
    },
  )
  const rendered = renderDialogue(template?.text ?? '…', {
    actorName: evalCtx.actor.name,
    targetName: evalCtx.target.name,
    topic: evalCtx.topic,
  })

  const state: MutableConversationState = {
    actor: evalCtx.actor,
    target: evalCtx.target,
    relationshipAb: evalCtx.relationshipAb!,
    relationshipBa: evalCtx.relationshipBa!,
  }
  const stateChanges = applyEffects(state, ruleEffects)

  let narrativePatch = applyActionNarrative(
    workingSession,
    state.relationshipAb,
    action,
  )
  state.relationshipAb = narrativePatch.relationshipAb
  workingSession = narrativePatch.session

  for (const rule of turnRules) {
    if (!matchedRules.includes(rule.id)) continue
    narrativePatch = applyRuleNarrative(
      narrativePatch.session,
      state.relationshipAb,
      rule,
    )
    state.relationshipAb = narrativePatch.relationshipAb
    workingSession = narrativePatch.session
  }

  const memories: MemoryRecord[] = []

  const pushMemory = (
    ownerId: string,
    relatedId: string,
    mc: NonNullable<(typeof turnRules)[0]['memoryCapture']>,
  ) => {
    memories.push({
      id: newId('mem'),
      ownerCharacterId: ownerId,
      relatedCharacterId: relatedId,
      eventType: mc.eventType,
      content: renderDialogue(mc.contentTemplate, {
        actorName: evalCtx.actor.name,
        targetName: evalCtx.target.name,
        topic: evalCtx.topic,
      }),
      sentiment: mc.sentiment,
      importance: mc.importance,
      baseImportance: mc.importance,
      createdAt: new Date().toISOString(),
      decayConfig: {
        enabled: true,
        ratePerDay: project.settings.memoryDecayPerDay,
      },
    })
  }

  const memoryRules = project.rules.filter(
    (r) => r.enabled && r.scope === 'memory' && r.memoryCapture,
  )
  for (const rule of memoryRules) {
    const mc = rule.memoryCapture!
  const tiers = mc.tiers ?? ['very_positive']
    if (!tiers.includes(tier)) continue
    if (!evaluateCondition(rule.conditions, evalCtx)) continue
    const owner = mc.owner ?? 'target'
    if (owner === 'target' || owner === 'both')
      pushMemory(evalCtx.target.id, evalCtx.actor.id, mc)
    if (owner === 'actor' || owner === 'both')
      pushMemory(evalCtx.actor.id, evalCtx.target.id, mc)
  }
  for (const rule of turnRules) {
    if (!matchedRules.includes(rule.id) || !rule.memoryCapture) continue
    const mc = rule.memoryCapture
    const tiers = mc.tiers ?? ['very_positive']
    if (!tiers.includes(tier)) continue
    const owner = mc.owner ?? 'target'
    if (owner === 'target' || owner === 'both')
      pushMemory(evalCtx.target.id, evalCtx.actor.id, mc)
    if (owner === 'actor' || owner === 'both')
      pushMemory(evalCtx.actor.id, evalCtx.target.id, mc)
  }

  const turn: ConversationTurn = {
    id: newId('turn'),
    sessionId: session.id,
    actorId,
    targetId,
    actionId,
    topicInterestId,
    score,
    outcomeTier: tier,
    dialogueTemplateId: template?.id,
    renderedDialogue: rendered,
    scoreBreakdown: breakdown,
    matchedRuleIds: matchedRules,
    stateChanges,
    timestamp: new Date().toISOString(),
  }

  return {
    ok: true,
    turn,
    state,
    memories,
    updatedSession: narrativePatch.session,
  }
}