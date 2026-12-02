import type { ConversationSession, Project } from '../schema/entities'
import { defaultSessionNarrative } from './narrative'
import { createSimulationRuntime } from '../simulation'

export type BatchPolicy = 'random' | 'highest_score'

export type BatchResult = {
  tierCounts: Record<string, Record<string, number>>
  unlockCounts: Record<string, number>
  plannerActCounts: Record<string, number>
  reactionOutcomes: Record<string, number>
  avgTurns: number
  npcEndRate: number
  relationshipDeltas: {
    affinity: number
    trust: number
    familiarity: number
  }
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
    narrative: defaultSessionNarrative(),
  }
}

export function runBatch({
  project,
  playerId,
  npcId,
  runs,
  maxTurns,
}: {
  project: Project
  playerId: string
  npcId: string
  runs: number
  maxTurns: number
  policy?: BatchPolicy
}): BatchResult {
  const tierCounts: BatchResult['tierCounts'] = {}
  const plannerActCounts: Record<string, number> = {}
  const reactionOutcomes: Record<string, number> = {}
  let totalTurns = 0
  let npcEnds = 0

  const snapshot = structuredClone(project)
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
    let speaker = playerId

    while (turnIdx < maxTurns && liveSession.status === 'active') {
      const target = speaker === playerId ? npcId : playerId
      const result = runtime.stepConversation({
        session: liveSession,
        actorId: speaker,
        targetId: target,
        turnIndex: turnIdx,
      })
      if (!result.ok) break
      runtime = createSimulationRuntime(result.project)
      liveSession =
        runtime.project.sessions.find((s) => s.id === session.id) ?? liveSession
      turnIdx += result.turns.length
      totalTurns += result.turns.length

      for (const turn of result.turns) {
        const tier = turn.outcomeTier
        tierCounts[tier] = tierCounts[tier] ?? {}
        const actId = turn.dialogueActId
        tierCounts[tier]![actId] = (tierCounts[tier]![actId] ?? 0) + 1
        plannerActCounts[actId] = (plannerActCounts[actId] ?? 0) + 1
        const ro = turn.reaction?.outcome ?? 'neutral'
        reactionOutcomes[ro] = (reactionOutcomes[ro] ?? 0) + 1
      }

      if (result.sessionEnded) {
        if (result.turns[0]?.actorId === npcId) npcEnds++
        break
      }
      speaker = speaker === playerId ? npcId : playerId
    }
  }

  const relAfter = createSimulationRuntime(snapshot).project.relationships.find(
    (r) => r.sourceCharacterId === playerId && r.targetCharacterId === npcId,
  )

  return {
    tierCounts,
    unlockCounts: {},
    plannerActCounts,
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