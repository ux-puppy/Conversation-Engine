import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ensureRelationships } from '../../engine/effects'
import { createSimulationRuntime } from '../../simulation'
import { newId } from '../../schema/ids'
import type { ConversationSession } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { useSimulationUiStore } from '../../store/simulationUiStore'
import { defaultSessionNarrative } from '../../engine/narrative'

const AUTOPLAY_MS_PER_TURN = 100

export function useSimulationConversation() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const navigate = useNavigate()

  const sessionId = useSimulationUiStore((s) => s.openSessionId)
  const setOpenSessionId = useSimulationUiStore((s) => s.setOpenSessionId)
  const setDockComposingNew = useSimulationUiStore((s) => s.setDockComposingNew)
  const expandedTurn = useSimulationUiStore((s) => s.expandedTurn)
  const setExpandedTurn = useSimulationUiStore((s) => s.setExpandedTurn)
  const debugForceActId = useSimulationUiStore((s) => s.debugForceActId)
  const setDebugForceActId = useSimulationUiStore((s) => s.setDebugForceActId)
  const autoPlay = useSimulationUiStore((s) => s.autoPlay)

  const scrollAnchorRef = useRef<HTMLDivElement>(null)

  const session = useMemo(
    () => project?.sessions.find((s) => s.id === sessionId) ?? null,
    [project, sessionId],
  )

  const turns = useMemo(
    () =>
      project?.turns
        .filter((t) => t.sessionId === sessionId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)) ?? [],
    [project, sessionId],
  )

  const playerId = session?.initiatorId ?? ''
  const npcId =
    session?.participantIds.find((id) => id !== session.initiatorId) ?? ''

  const player = project?.characters.find((c) => c.id === playerId)
  const npc = project?.characters.find((c) => c.id === npcId)
  const isLive = session?.status === 'active'

  const rels =
    player && npc && project
      ? ensureRelationships(project, player.id, npc.id)
      : null

  const nextSpeakerId = useMemo(() => {
    if (!session || !isLive) return null
    const last = turns[turns.length - 1]
    if (!last) return session.initiatorId
    return last.actorId === playerId ? npcId : playerId
  }, [session, turns, playerId, npcId, isLive])

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns.length])

  function applyRuntimeResult(np: typeof project) {
    if (!np) return
    patchProject((p) => {
      p.characters = np.characters
      p.relationships = np.relationships
      p.turns = np.turns
      p.sessions = np.sessions
      p.memories = np.memories
      p.updatedAt = np.updatedAt
    })
  }

  const stepTurn = useCallback(
    (actorId?: string) => {
      if (!session || !player || !npc || !project || !isLive) return
      const speaker = actorId ?? nextSpeakerId
      if (!speaker) return
      const target = speaker === playerId ? npcId : playerId

      const freshProject = structuredClone(useProjectStore.getState().project!)
      const freshSession = freshProject.sessions.find((s) => s.id === session.id)
      if (!freshSession) return

      const runtime = createSimulationRuntime(freshProject)
      const planOptions =
        speaker === playerId && debugForceActId
          ? { forceDialogueActId: debugForceActId }
          : undefined

      const result = runtime.stepConversation({
        session: freshSession,
        actorId: speaker,
        targetId: target,
        turnIndex: turns.length,
        planOptions,
      })

      if (!result.ok) return
      applyRuntimeResult(result.project)
      setExpandedTurn(result.turns.at(-1)?.id ?? null)
      if (speaker === playerId) setDebugForceActId(null)
    },
    [
      session,
      player,
      npc,
      project,
      isLive,
      nextSpeakerId,
      playerId,
      npcId,
      turns.length,
      debugForceActId,
      patchProject,
      setExpandedTurn,
      setDebugForceActId,
    ],
  )

  const stepExchange = useCallback(() => {
    stepTurn(playerId)
    setTimeout(() => stepTurn(npcId), 0)
  }, [stepTurn, playerId, npcId])

  useEffect(() => {
    if (!autoPlay || !isLive || !nextSpeakerId) return
    const t = setTimeout(() => stepTurn(), AUTOPLAY_MS_PER_TURN)
    return () => clearTimeout(t)
  }, [autoPlay, isLive, nextSpeakerId, turns.length, stepTurn])

  function endSession() {
    if (!sessionId) return
    patchProject((p) => {
      const s = p.sessions.find((x) => x.id === sessionId)
      if (s) {
        s.status = 'ended'
        s.endedAt = new Date().toISOString()
      }
    })
  }

  function leaveChat() {
    setDockComposingNew(false)
    setOpenSessionId(null)
    setExpandedTurn(null)
    setDebugForceActId(null)
  }

  function startSession(
    playerCharacterId: string,
    otherId: string,
    options?: { opening?: 'player' | 'npc' },
  ) {
    if (!playerCharacterId || !otherId || playerCharacterId === otherId) return
    const newSession: ConversationSession = {
      id: newId('session'),
      participantIds: [playerCharacterId, otherId],
      initiatorId: playerCharacterId,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active',
      narrative: defaultSessionNarrative(),
    }
    const opening = options?.opening ?? 'player'

    patchProject((p) => {
      p.sessions.push(newSession)
    })
    setDockComposingNew(false)
    setOpenSessionId(newSession.id)
    setExpandedTurn(null)

    if (opening === 'npc') {
      setTimeout(() => {
        const fresh = structuredClone(useProjectStore.getState().project!)
        const sess = fresh.sessions.find((s) => s.id === newSession.id)
        if (!sess) return
        const rt = createSimulationRuntime(fresh)
        const r = rt.stepConversation({
          session: sess,
          actorId: otherId,
          targetId: playerCharacterId,
          turnIndex: 0,
        })
        if (r.ok) applyRuntimeResult(r.project)
        if (r.ok) setExpandedTurn(r.turns[0]?.id ?? null)
      }, 0)
    }
  }

  return {
    project,
    patchProject,
    navigate,
    session,
    sessionId,
    setOpenSessionId,
    turns,
    player,
    npc,
    isLive,
    rels,
    expandedTurn,
    setExpandedTurn,
    scrollAnchorRef,
    nextSpeakerId,
    stepTurn,
    stepExchange,
    debugForceActId,
    setDebugForceActId,
    autoPlay,
    endSession,
    leaveChat,
    startSession,
  }
}