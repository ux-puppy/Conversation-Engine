import { newId } from '../../schema/ids'
import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../../schema/entities'
import { applyActNarrative, defaultSessionNarrative } from '../../engine/narrative'
import { resolveTopicLabel } from '../../engine/topic'
import {
  ensureRelationships,
  type MutableConversationState,
} from '../../engine/effects'
import { mulberry32, seedFromSession } from '../../engine/rng'
import { updateSessionRepetition } from '../../engine/repetition'
import { buildContext } from '../infrastructure/buildContext'
import { getDialogueAct } from '../acts/database'
import { computeExecutionScore } from '../acts/executionScore'
import { evaluateReaction } from '../reaction/evaluate'
import { resolveOutcome } from '../outcome/resolve'
import { captureMemoriesFromAct } from '../memory/capture'
import type { SimulationEventBus } from '../infrastructure/eventBus'
import { planTurn, type PlanTurnOptions } from '../../planner/planTurn'
import { retrieveDialogueLine, renderDialogue } from '../../dialogue/retrieve'
import { validateLine } from '../../dialogue/validateLine'

export type ProcessTurnInput = {
  project: Project
  session: ConversationSession
  actorId: string
  targetId: string
  turnIndex: number
  topicInterestId?: string
  planOptions?: PlanTurnOptions
  bus?: SimulationEventBus
}

export type ProcessTurnResult =
  | {
      ok: false
      selection: { status: 'blocked'; reasons: string[] }
    }
  | {
      ok: true
      turn: ConversationTurn
      state: MutableConversationState
      memories: MemoryRecord[]
      updatedSession: ConversationSession
    }

export function processTurn(input: ProcessTurnInput): ProcessTurnResult {
  const {
    project,
    session,
    actorId,
    targetId,
    turnIndex,
    topicInterestId,
    planOptions,
    bus,
  } = input

  const actor = project.characters.find((c) => c.id === actorId)
  const target = project.characters.find((c) => c.id === targetId)
  if (!actor || !target) {
    return {
      ok: false,
      selection: { status: 'blocked', reasons: ['Invalid participants.'] },
    }
  }

  let workingSession: ConversationSession = {
    ...session,
    narrative: {
      ...defaultSessionNarrative(),
      ...session.narrative,
      repetition:
        session.narrative?.repetition ?? defaultSessionNarrative().repetition,
    },
  }
  if (topicInterestId) {
    workingSession = {
      ...workingSession,
      narrative: { ...workingSession.narrative, topicInterestId },
    }
  }

  const ctx = buildContext({
    project,
    session: workingSession,
    actorId,
    targetId,
  })

  const plan = planTurn(project, workingSession, ctx, turnIndex, planOptions)
  const act = getDialogueAct(project, plan.dialogueActId)
  if (!act) {
    return {
      ok: false,
      selection: { status: 'blocked', reasons: ['Planner chose unknown act.'] },
    }
  }

  const topicLabel = resolveTopicLabel(project, workingSession, act)
  const ctxWithTopic = buildContext({
    project,
    session: workingSession,
    actorId,
    targetId,
    currentDialogueActId: act.id,
    topic: topicLabel,
  })

  const execution = computeExecutionScore(
    project,
    ctxWithTopic,
    act,
    turnIndex,
    session.id,
    0,
  )

  const reaction = evaluateReaction(
    project,
    act,
    ctxWithTopic,
    execution.score,
    { intent: act.intent, topics: [], tones: [plan.tone ?? 'neutral'] },
  )

  const { ab, ba } = ensureRelationships(project, actorId, targetId)
  const state: MutableConversationState = {
    actor: structuredClone(actor),
    target: structuredClone(target),
    relationshipAb: structuredClone(ab),
    relationshipBa: structuredClone(ba),
  }

  const resolution = resolveOutcome(
    project,
    act,
    execution.outcomeTier,
    reaction,
    state,
    ctxWithTopic,
  )

  const rngPick = mulberry32(seedFromSession(session.id, turnIndex + 1000))
  const retrieved = retrieveDialogueLine(
    project,
    ctxWithTopic,
    plan,
    execution.outcomeTier,
    ctxWithTopic.recentLineIds,
    rngPick,
    reaction.outcome,
  )

  const line = retrieved?.line
  if (!line) {
    return {
      ok: false,
      selection: { status: 'blocked', reasons: ['No suitable dialogue line.'] },
    }
  }

  const lineError = validateLine(line, ctxWithTopic, act.id)
  if (lineError) {
    return {
      ok: false,
      selection: { status: 'blocked', reasons: [lineError] },
    }
  }

  const rendered = renderDialogue(line.text, {
    actorName: ctx.actor.name,
    targetName: ctx.target.name,
    topic: ctxWithTopic.topic,
  })

  let narrativePatch = applyActNarrative(
    workingSession,
    state.relationshipAb,
    act,
  )
  state.relationshipAb = narrativePatch.relationshipAb
  workingSession = {
    ...narrativePatch.session,
    narrative: {
      ...narrativePatch.session.narrative,
      lastSpeakerId: actorId,
      topicInterestId: plan.topicId ?? topicInterestId,
      engagement: Math.min(
        100,
        (workingSession.narrative?.engagement ?? 50) + 4,
      ),
      atmosphere: plan.tone,
    },
  }
  workingSession = updateSessionRepetition(
    workingSession,
    act,
    line,
    reaction.outcome,
    plan.intent,
  )

  const memories = captureMemoriesFromAct(
    project,
    act,
    execution.outcomeTier,
    ctxWithTopic,
  )

  const turn: ConversationTurn = {
    id: newId('turn'),
    sessionId: session.id,
    actorId,
    targetId,
    dialogueActId: act.id,
    dialogueLineId: line.id,
    interpretedIntent: act.intent,
    planner: {
      dialogueActId: plan.dialogueActId,
      intent: plan.intent,
      topicId: plan.topicId,
      tone: plan.tone,
      decision: plan.decision,
      candidateLineIds: retrieved.candidates.map((c) => c.lineId),
    },
    topicInterestId: plan.topicId ?? topicInterestId,
    score: execution.score,
    outcomeTier: execution.outcomeTier,
    dialogueTemplateId: line.id,
    renderedDialogue: rendered,
    scoreBreakdown: execution.breakdown,
    stateChanges: resolution.stateChanges,
    timestamp: new Date().toISOString(),
    selection: {
      status: 'available',
      reasons: [],
      chosenId: act.id,
      rankedCandidates: plan.rankedActIds.map((r) => ({
        actionId: r.dialogueActId,
        score: r.score,
      })),
    },
    execution,
    reaction,
    resolution,
    dialogue: {
      templateId: line.id,
      rendered,
      source: 'template',
    },
    effectResolutions: resolution.effectResolutions,
  }

  bus?.emit('interaction.performed', {
    sessionId: session.id,
    turnId: turn.id,
    actionId: act.id,
  })
  bus?.emit('reaction.resolved', {
    sessionId: session.id,
    turnId: turn.id,
    outcome: reaction.outcome,
  })
  for (const m of memories) {
    bus?.emit('memory.recorded', { memoryId: m.id, ownerId: m.ownerCharacterId })
  }
  bus?.emit('state.updated', { sessionId: session.id, turnId: turn.id })

  if (plan.decision === 'end' || act.endsConversation) {
    workingSession = {
      ...workingSession,
      status: 'ended',
      endedAt: new Date().toISOString(),
    }
  }

  return { ok: true, turn, state, memories, updatedSession: workingSession }
}