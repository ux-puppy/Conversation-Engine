import type { ConversationSession, Project } from '../schema/entities'
import { evaluateEligibility } from './conditions'
import { buildEvalContext } from './context'
import { applyConversationState } from './applyConversationState'
import { ensureRelationships } from './effects'
import { resolvePlayerTurnWithNpcReply } from './playerTurnWithReply'

export type BatchPolicy = 'random' | 'highest_score'

export type BatchResult = {
  tierCounts: Record<string, Record<string, number>>
  unlockCounts: Record<string, number>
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
    narrative: { flags: [] },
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
  const player = project.characters.find((c) => c.id === playerId)
  const npc = project.characters.find((c) => c.id === npcId)
  if (!player || !npc) return null

  const candidates: { id: string; score?: number }[] = []
  for (const action of project.actions) {
    if (!action.enabled || action.endsConversation) continue
    const evalCtx = buildEvalContext({
      project,
      session,
      actorId: playerId,
      targetId: npcId,
      currentActionId: action.id,
    })
    const gate = evaluateEligibility(action, evalCtx)
    if (!gate.eligible) continue
    if (policy === 'highest_score') {
      candidates.push({ id: action.id, score: action.baseScore })
    } else {
      candidates.push({ id: action.id })
    }
  }
  if (candidates.length === 0) return null
  if (policy === 'highest_score') {
    candidates.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    return candidates[0]!.id
  }
  const i = Math.floor(rngNext(seed) * candidates.length)
  return candidates[i]!.id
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
  const tierCounts: Record<string, Record<string, number>> = {}
  const unlockCounts: Record<string, number> = {}
  let totalTurns = 0
  let npcEnds = 0
  let dAff = 0
  let dTrust = 0
  let dFam = 0
  const seed = { n: project.settings.deterministicMode ? 1 : 42_001 }

  for (let r = 0; r < runs; r++) {
    const scratch = structuredClone(project)
    const session = newSession(playerId, npcId, r)
    scratch.sessions.push(session)
  const rel0 = ensureRelationships(scratch, playerId, npcId)
  const aff0 = rel0.ab.affinity
  const trust0 = rel0.ab.trust
  const fam0 = rel0.ab.familiarity

    let turnIdx = 0
    while (turnIdx < maxTurns) {
      const live = scratch.sessions.find((s) => s.id === session.id)!
      const actionId = pickPlayerAction(
        scratch,
        live,
        playerId,
        npcId,
        policy,
        seed,
      )
      if (!actionId) break
      const result = resolvePlayerTurnWithNpcReply({
        project: scratch,
        session: live,
        playerId,
        npcId,
        actionId,
        turnIndexStart: turnIdx,
      })
      if (!result.ok) break
      applyConversationState(scratch, result.finalState)
      const sess = scratch.sessions.find((s) => s.id === session.id)!
      sess.narrative = result.updatedSession.narrative
      for (const turn of result.turns) {
        scratch.turns.push(turn)
        sess.turnIds.push(turn.id)
        const actorAction = actionId
        const tier = turn.outcomeTier
        tierCounts[actorAction] ??= {}
        tierCounts[actorAction][tier] =
          (tierCounts[actorAction][tier] ?? 0) + 1
      }
      scratch.memories.push(...result.memories)
      turnIdx += result.turns.length
      if (result.sessionEnded) {
        if (result.turns.at(-1)?.actorId === npcId) npcEnds++
        break
      }
    }
    totalTurns += turnIdx
    const rel1 = ensureRelationships(scratch, playerId, npcId)
    dAff += rel1.ab.affinity - aff0
    dTrust += rel1.ab.trust - trust0
    dFam += rel1.ab.familiarity - fam0

    for (const action of scratch.actions) {
      if (
        action.eligibility.type !== 'group' ||
        action.eligibility.children.length === 0
      )
        continue
      const evalCtx = buildEvalContext({
        project: scratch,
        session: scratch.sessions.find((s) => s.id === session.id)!,
        actorId: playerId,
        targetId: npcId,
        currentActionId: action.id,
      })
      if (evaluateEligibility(action, evalCtx).eligible) {
        unlockCounts[action.id] = (unlockCounts[action.id] ?? 0) + 1
      }
    }
  }

  return {
    tierCounts,
    unlockCounts,
    avgTurns: runs > 0 ? totalTurns / runs : 0,
    npcEndRate: runs > 0 ? npcEnds / runs : 0,
    relationshipDeltas: {
      affinity: runs > 0 ? dAff / runs : 0,
      trust: runs > 0 ? dTrust / runs : 0,
      familiarity: runs > 0 ? dFam / runs : 0,
    },
  }
}