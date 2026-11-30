import type { ConversationSession, Project } from '../schema/entities'
import { evaluateEligibility } from './conditions'
import { createSimulationRuntime } from '../simulation'
import { buildContext } from '../simulation/infrastructure/buildContext'
import { evaluateInteraction, isInteractionAllowed } from '../simulation/interactions/evaluator'

export type BatchPolicy = 'random' | 'highest_score'

export type BatchResult = {
  tierCounts: Record<string, Record<string, number>>
  unlockCounts: Record<string, number>
  availabilityCounts: Record<string, { available: number; risky: number; unavailable: number }>
  reactionOutcomes: Record<string, number>
  avgTurns: number
  npcEndRate: number
  relationshipDeltas: {
    affinity: number
    trust: number
    familiarity: number
  }
}

function rngNext(seed: { n: number }) {
  seed.n = (seed.n * 1664525 + 1013904223) >>> 0
  return seed.n / 0x100000000
}

function newSession(
  playerId: string,
  npcId: string,
  idx: number,
): ConversationSession {
  return {
    id: `batch_${idx}`,
    participantIds: [playerId, npcId],
    initiatorId: playerId,
    startedAt: new Date().toISOString(),
    turnIds: [],
    status: 'active',
    narrative: {
      flags: [],
      repetition: {
        actionCounts: {},
        topicCounts: {},
        lastReactionByAction: {},
      },
    },
  }
}

function pickPlayerAction(
  project: Project,
  session: ConversationSession,
  playerId: string,
  npcId: string,
  policy: BatchPolicy,
  seed: { n: number },
): string | null {
  const ctx = buildContext({
    project,
    session,
    actorId: playerId,
    targetId: npcId,
  })
  const candidates: { id: string; score: number }[] = []
  for (const action of project.actions) {
    if (!action.enabled || action.endsConversation) continue
    const evaluated = evaluateInteraction(
      project,
      action,
      { ...ctx, currentActionId: action.id },
      project.turns.filter((t) => t.sessionId === session.id).length,
    )
    if (!isInteractionAllowed(evaluated)) continue
    if (!evaluateEligibility(action, { ...ctx, currentActionId: action.id }).eligible) {
      continue
    }
    candidates.push({ id: action.id, score: evaluated.suitability })
  }
  if (candidates.length === 0) return null
  if (policy === 'highest_score') {
    candidates.sort((a, b) => b.score - a.score)
    return candidates[0]!.id
  }
  const idx = Math.floor(rngNext(seed) * candidates.length)
  return candidates[idx]!.id
}

export function runBatch({
  project,
  playerId,
  npcId,
  runs,
  maxTurns,
  policy,
}: {
  project: Project
  playerId: string
  npcId: string
  runs: number
  maxTurns: number
  policy: BatchPolicy
}): BatchResult {
  const tierCounts: BatchResult['tierCounts'] = {}
  const unlockCounts: Record<string, number> = {}
  const availabilityCounts: BatchResult['availabilityCounts'] = {}
  const reactionOutcomes: Record<string, number> = {}
  let totalTurns = 0
  let npcEnds = 0

  const seed = { n: 42 }
  let snapshot = structuredClone(project)
  const relBefore = snapshot.relationships.find(
    (r) =>
      r.sourceCharacterId === playerId && r.targetCharacterId === npcId,
  )
  const startAffinity = relBefore?.affinity ?? 0
  const startTrust = relBefore?.trust ?? 0
  const startFam = relBefore?.familiarity ?? 0

  for (let run = 0; run < runs; run++) {
    let runtime = createSimulationRuntime(structuredClone(snapshot))
    const session = newSession(playerId, npcId, run)
    runtime = createSimulationRuntime({
      ...runtime.project,
      sessions: [...runtime.project.sessions, session],
    })
    let liveSession = session
    let turnIdx = 0

    while (turnIdx < maxTurns && liveSession.status === 'active') {
      const actionId = pickPlayerAction(
        runtime.project,
        liveSession,
        playerId,
        npcId,
        policy,
        seed,
      )
      if (!actionId) break

      const evaluated = evaluateInteraction(
        runtime.project,
        runtime.project.actions.find((a) => a.id === actionId)!,
        buildContext({
          project: runtime.project,
          session: liveSession,
          actorId: playerId,
          targetId: npcId,
          currentActionId: actionId,
        }),
        turnIdx,
      )
      const state = evaluated.selection.status
      const bucket = availabilityCounts[actionId] ?? {
        available: 0,
        risky: 0,
        unavailable: 0,
      }
      if (state === 'blocked') bucket.unavailable++
      else if (state === 'discouraged') bucket.risky++
      else bucket.available++
      availabilityCounts[actionId] = bucket

      const result = runtime.performInteractionWithNpcReply({
        session: liveSession,
        playerId,
        npcId,
        actionId,
        turnIndexStart: turnIdx,
      })
      if (!result.ok) break

      runtime = createSimulationRuntime(result.project)
      liveSession =
        runtime.project.sessions.find((s) => s.id === session.id) ?? liveSession
      turnIdx += result.turns.length
      totalTurns += result.turns.length

      for (const turn of result.turns) {
        const name = turn.actionId
        const tier = turn.execution?.outcomeTier ?? turn.outcomeTier
        if (!tierCounts[name]) tierCounts[name] = {}
        tierCounts[name][tier] = (tierCounts[name][tier] ?? 0) + 1
        const ro = turn.reaction?.outcome
        if (ro) reactionOutcomes[ro] = (reactionOutcomes[ro] ?? 0) + 1
        if (turn.actorId === npcId && turn.actionId.includes('end')) npcEnds++
      }
      unlockCounts[actionId] = (unlockCounts[actionId] ?? 0) + 1
      if (result.sessionEnded) break
      snapshot = result.project
    }
  }

  const relAfter = snapshot.relationships.find(
    (r) =>
      r.sourceCharacterId === playerId && r.targetCharacterId === npcId,
  )

  return {
    tierCounts,
    unlockCounts,
    availabilityCounts,
    reactionOutcomes,
    avgTurns: runs > 0 ? totalTurns / runs : 0,
    npcEndRate: runs > 0 ? npcEnds / runs : 0,
    relationshipDeltas: {
      affinity: (relAfter?.affinity ?? startAffinity) - startAffinity,
      trust: (relAfter?.trust ?? startTrust) - startTrust,
      familiarity: (relAfter?.familiarity ?? startFam) - startFam,
    },
  }
}