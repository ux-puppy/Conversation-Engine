import { repetitionBlockReason } from './repetition'
import { getCharacterConversationTags } from '../schema/characterIdentity'
import type { ConditionNode } from '../schema/conditions'
import type {
  DialogueActDefinition,
  Character,
  ConversationTurn,
  Project,
  Relationship,
  SessionNarrative,
} from '../schema/entities'

export type EvalContext = {
  project: Project
  /** Extended in buildContext */
  recentLineIds?: string[]
  actor: Character
  target: Character
  relationshipAb: Relationship | undefined
  relationshipBa: Relationship | undefined
  lastActionId?: string
  ownLastActionId?: string
  currentActionId?: string
  topic?: string
  sessionId?: string
  sessionNarrative?: SessionNarrative
  sessionTurns?: ConversationTurn[]
}

function getCharacter(
  ctx: EvalContext,
  who: 'actor' | 'target',
): Character {
  return who === 'actor' ? ctx.actor : ctx.target
}

function readLeafValue(
  ctx: EvalContext,
  who: 'actor' | 'target',
  subject: string,
  refId?: string,
): number | boolean | string | undefined {
  const c = getCharacter(ctx, who)
  switch (subject) {
    case 'mood':
      return c.emotionalState.mood
    case 'happiness':
      return c.emotionalState.happiness
    case 'flirtiness':
      return c.emotionalState.flirtiness
    case 'anger':
      return c.emotionalState.anger
    case 'anxiety':
      return c.emotionalState.anxiety
    case 'playfulness':
      return c.emotionalState.playfulness
    case 'energy':
      return c.emotionalState.energy
    case 'socialBattery':
      return c.emotionalState.socialBattery
    case 'trait': {
      if (!refId) return false
      const a = c.traitAssignments.find((t) => t.traitId === refId)
      return a?.strength ?? 0
    }
    case 'skill': {
      if (!refId) return 0
      const s = c.skillLevels.find((x) => x.skillId === refId)
      return s?.level ?? 0
    }
    case 'preference': {
      if (!refId) return 0
      const p = c.socialPreferenceValues.find((x) => x.preferenceId === refId)
      return p?.value ?? 0
    }
    case 'interest': {
      if (!refId) return 0
      const i = c.interestValues.find((x) => x.interestId === refId)
      return i?.value ?? 0
    }
    case 'affinity': {
      const rel =
        who === 'actor' ? ctx.relationshipAb : ctx.relationshipBa
      return rel?.affinity ?? 0
    }
    case 'trust': {
      const rel =
        who === 'actor' ? ctx.relationshipAb : ctx.relationshipBa
      return rel?.trust ?? 0
    }
    case 'familiarity': {
      const rel =
        who === 'actor' ? ctx.relationshipAb : ctx.relationshipBa
      return rel?.familiarity ?? 0
    }
    case 'topic':
      return ctx.topic ?? ''
    case 'recentAction':
      return ctx.lastActionId ?? ''
    case 'ownLastAction':
      return ctx.ownLastActionId ?? ''
    case 'currentAction':
      return ctx.currentActionId ?? ''
    case 'topicInterest':
      return ctx.sessionNarrative?.topicInterestId ?? ''
    case 'sessionFlag': {
      if (!refId) return false
      return (ctx.sessionNarrative?.flags ?? []).includes(refId)
    }
    case 'relationshipFlag': {
      if (!refId) return false
      return (ctx.relationshipAb?.narrativeFlags ?? []).includes(refId)
    }
    case 'sessionAction': {
      if (!refId) return false
      const turns = ctx.sessionTurns ?? []
      return turns.some(
        (t) => t.actorId === ctx.actor.id && t.dialogueActId === refId,
      )
    }
    case 'identityTag': {
      if (!refId) return false
      return getCharacterConversationTags(c, ctx.project).includes(refId)
    }
    default: {
      const rel =
        who === 'actor' ? ctx.relationshipAb : ctx.relationshipBa
      if (rel) {
        const row = rel as Record<string, number>
        if (subject in row && typeof row[subject] === 'number') {
          return row[subject]
        }
      }
      const emo = c.emotionalState as Record<string, number>
      if (subject in emo) return emo[subject]
      return undefined
    }
  }
}

function compare(
  left: number | boolean | string | undefined,
  comparator: string,
  right: string | number | boolean,
): boolean {
  if (comparator === 'has') {
    return Boolean(left)
  }
  if (comparator === 'notHas') {
    return !left
  }
  const l = left
  const r = right
  if (typeof l === 'string' || typeof r === 'string') {
    if (comparator === 'eq') return String(l) === String(r)
    if (comparator === 'neq') return String(l) !== String(r)
    return false
  }
  const ln = Number(l ?? 0)
  const rn = Number(r)
  switch (comparator) {
    case 'eq':
      return ln === rn
    case 'neq':
      return ln !== rn
    case 'gt':
      return ln > rn
    case 'gte':
      return ln >= rn
    case 'lt':
      return ln < rn
    case 'lte':
      return ln <= rn
    default:
      return false
  }
}

export function evaluateCondition(
  node: ConditionNode,
  ctx: EvalContext,
): boolean {
  if (node.type === 'leaf') {
    if (node.subject === 'trait' && node.comparator === 'has') {
      const val = readLeafValue(ctx, node.who, node.subject, node.refId)
      return Number(val) > 0
    }
    if (
      node.subject === 'sessionFlag' ||
      node.subject === 'relationshipFlag' ||
      node.subject === 'sessionAction'
    ) {
      const has = Boolean(
        readLeafValue(ctx, node.who, node.subject, node.refId),
      )
      if (node.comparator === 'has') return has
      if (node.comparator === 'notHas') return !has
      return false
    }
    if (node.subject === 'sharedMemory') {
      const eventType = String(node.value)
      const has = ctx.project.memories.some(
        (m) =>
          m.ownerCharacterId === ctx.target.id &&
          m.relatedCharacterId === ctx.actor.id &&
          m.eventType === eventType,
      )
      if (node.comparator === 'has') return has
      if (node.comparator === 'notHas') return !has
      return false
    }
    if (node.subject === 'topicInterest') {
      const left = ctx.sessionNarrative?.topicInterestId ?? ''
      return compare(left, node.comparator, node.refId ?? node.value)
    }
    const left = readLeafValue(ctx, node.who, node.subject, node.refId)
    return compare(left, node.comparator, node.value)
  }
  const results = node.children.map((c) => evaluateCondition(c, ctx))
  if (node.op === 'AND') return results.every(Boolean)
  return results.some(Boolean)
}

export type EligibilityResult =
  | { eligible: true }
  | { eligible: false; reasons: string[] }

export function evaluateEligibility(
  act: DialogueActDefinition,
  ctx: EvalContext,
): EligibilityResult {
  const reasons: string[] = []
  if (!act.enabled) {
    reasons.push('Dialogue act is disabled.')
  }
  if (act.requiredSkillId) {
    const skill = ctx.actor.skillLevels.find(
      (s) => s.skillId === act.requiredSkillId,
    )
    const def = ctx.project.skills.find((s) => s.id === act.requiredSkillId)
    if (!skill || skill.level < 1) {
      reasons.push(
        `Requires skill: ${def?.name ?? act.requiredSkillId} (level 1+).`,
      )
    }
  }
  if (act.minFamiliarity != null && ctx.relationshipAb) {
    if (ctx.relationshipAb.familiarity < act.minFamiliarity) {
      reasons.push(
        `Requires familiarity ≥ ${act.minFamiliarity} (currently ${ctx.relationshipAb.familiarity}).`,
      )
    }
  }
  if (
    act.eligibility.type === 'group' &&
    act.eligibility.children.length > 0
  ) {
    if (!evaluateCondition(act.eligibility, ctx)) {
      reasons.push('Custom eligibility conditions not met.')
    }
  }
  const repeatReason = repetitionBlockReason(act, ctx)
  if (repeatReason) reasons.push(repeatReason)
  return reasons.length === 0
    ? { eligible: true }
    : { eligible: false, reasons }
}