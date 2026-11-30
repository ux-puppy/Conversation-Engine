import { newId } from '../../schema/ids'
import type {
  ConversationSession,
  ConversationTurn,
  MemoryRecord,
  Project,
} from '../../schema/entities'
import { inferDialoguePick } from '../../dialogue/conversationFlow'
import {
  renderDialogue,
  selectDialogueTemplate,
  type DialoguePickContext,
} from '../../dialogue/select'
import { applyActionNarrative, defaultSessionNarrative } from '../../engine/narrative'
import { resolveTopicLabel } from '../../engine/topic'
import {
  ensureRelationships,
  type MutableConversationState,
} from '../../engine/effects'
import { mulberry32, seedFromSession } from '../../engine/rng'
import { updateSessionRepetition } from '../../engine/repetition'
import { buildContext } from '../infrastructure/buildContext'
import { getInteraction } from '../interactions/database'
import {
  evaluateInteraction,
  isInteractionAllowed,
} from '../interactions/evaluator'
import { computeExecutionScore } from '../interactions/executionScore'
import { evaluateReaction } from '../reaction/evaluate'
import { resolveOutcome } from '../outcome/resolve'
import { captureMemoriesFromAction } from '../memory/capture'
import type { SimulationEventBus } from '../infrastructure/eventBus'

export type ProcessTurnInput = {
  project: Project
  session: ConversationSession
  actorId: string
  targetId: string
  actionId: string
  turnIndex: number
  topicInterestId?: string
  dialoguePick?: DialoguePickContext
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
    actionId,
    turnIndex,
    topicInterestId,
    dialoguePick,
    bus,
  } = input

  const action = getInteraction(project, actionId)
  const actor = project.characters.find((c) => c.id === actorId)
  const target = project.characters.find((c) => c.id === targetId)
  if (!action || !actor || !target) {
    return {
      ok: false,
      selection: { status: 'blocked', reasons: ['Invalid participants or action.'] },
    }
  }

  let workingSession: ConversationSession = {
    ...session,
    narrative: {
      ...defaultSessionNarrative(),
      ...session.narrative,
      repetition: session.narrative?.repetition ?? defaultSessionNarrative().repetition,
    },
  }
  if (topicInterestId) {
    workingSession = {
      ...workingSession,
      narrative: { ...workingSession.narrative, topicInterestId },
    }
  }

  const topicLabel = resolveTopicLabel(project, workingSession, action)
  const ctx = buildContext({
    project,
    session: workingSession,
    actorId,
    targetId,
    currentActionId: actionId,
    topic: topicLabel,
  })

  const evaluated = evaluateInteraction(project, action, ctx, turnIndex)
  if (!isInteractionAllowed(evaluated)) {
    return {
      ok: false,
      selection: {
        status: 'blocked',
        reasons: evaluated.selection.reasons.length
          ? evaluated.selection.reasons
          : ['Interaction blocked.'],
      },
    }
  }

  const riskPenalty =
    evaluated.selection.status === 'discouraged' ? 8 : 0
  const execution = computeExecutionScore(
    project,
    ctx,
    action,
    turnIndex,
    session.id,
    riskPenalty,
  )

  const reaction = evaluateReaction(project, action, ctx, execution.score)

  const { ab, ba } = ensureRelationships(project, actorId, targetId)
  const state: MutableConversationState = {
    actor: structuredClone(actor),
    target: structuredClone(target),
    relationshipAb: structuredClone(ab),
    relationshipBa: structuredClone(ba),
  }

  const resolution = resolveOutcome(
    project,
    action,
    execution.outcomeTier,
    reaction,
    state,
    ctx,
  )

  const pick = inferDialoguePick(project, workingSession, actorId, dialoguePick)
  const rngPick = mulberry32(seedFromSession(session.id, turnIndex + 1000))
  const template = selectDialogueTemplate(
    project.dialogueTemplates,
    actionId,
    execution.outcomeTier,
    action.tags,
    rngPick,
    {
      pick,
      evalCtx: ctx,
      recentTemplateIds: ctx.recentTemplateIds,
      reactionOutcome: reaction.outcome,
    },
  )
  const rendered = renderDialogue(template?.text ?? '…', {
    actorName: ctx.actor.name,
    targetName: ctx.target.name,
    topic: ctx.topic,
  })

  let narrativePatch = applyActionNarrative(
    workingSession,
    state.relationshipAb,
    action,
  )
  state.relationshipAb = narrativePatch.relationshipAb
  workingSession = narrativePatch.session
  workingSession = updateSessionRepetition(
    workingSession,
    action,
    reaction.outcome,
  )

  const memories = captureMemoriesFromAction(
    project,
    action,
    execution.outcomeTier,
    ctx,
  )

  const turn: ConversationTurn = {
    id: newId('turn'),
    sessionId: session.id,
    actorId,
    targetId,
    actionId,
    topicInterestId,
    score: execution.score,
    outcomeTier: execution.outcomeTier,
    dialogueTemplateId: template?.id,
    renderedDialogue: rendered,
    scoreBreakdown: execution.breakdown,
    stateChanges: resolution.stateChanges,
    timestamp: new Date().toISOString(),
    selection: {
      ...evaluated.selection,
      chosenId: actionId,
    },
    execution,
    reaction,
    resolution,
    dialogue: {
      templateId: template?.id,
      rendered,
      source: 'template',
    },
    effectResolutions: resolution.effectResolutions,
  }

  bus?.emit('interaction.performed', {
    sessionId: session.id,
    turnId: turn.id,
    actionId,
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

  return { ok: true, turn, state, memories, updatedSession: workingSession }
}