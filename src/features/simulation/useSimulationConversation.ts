import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { evaluateEligibility } from '../../engine/conditions'
import { ensureRelationships } from '../../engine/effects'
import {
  lastOpponentTurn,
  rankReplyActions,
} from '../../dialogue/conversationFlow'
import { selectOpeningInteractionForCharacter } from '../../simulation/autonomy/selectInteraction'
import { createSimulationRuntime } from '../../simulation'
import { buildContext } from '../../simulation/infrastructure/buildContext'
import { evaluateInteraction } from '../../simulation/interactions/evaluator'
import type { InteractionSelectionResult } from '../../schema/turn'
import {
  generateNpcLine,
  getLlmUnavailableReason,
  isLlmAvailable,
} from '../../llm/generateNpcLine'
import { shouldShowLlmTurnError } from '../../llm/llmAvailability'
import { newId } from '../../schema/ids'
import type { ActionDefinition, ConversationSession } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { useSimulationUiStore } from '../../store/simulationUiStore'

export function useSimulationConversation() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const navigate = useNavigate()

  const sessionId = useSimulationUiStore((s) => s.openSessionId)
  const setOpenSessionId = useSimulationUiStore((s) => s.setOpenSessionId)
  const setDockComposingNew = useSimulationUiStore((s) => s.setDockComposingNew)
  const expandedTurn = useSimulationUiStore((s) => s.expandedTurn)
  const setExpandedTurn = useSimulationUiStore((s) => s.setExpandedTurn)
  const whyActionId = useSimulationUiStore((s) => s.whyActionId)
  const setWhyActionId = useSimulationUiStore((s) => s.setWhyActionId)
  const topicPick = useSimulationUiStore((s) => s.topicPick)
  const setTopicPick = useSimulationUiStore((s) => s.setTopicPick)
  const generatingTurnId = useSimulationUiStore((s) => s.generatingTurnId)
  const setGeneratingTurnId = useSimulationUiStore((s) => s.setGeneratingTurnId)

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

  const llmUnavailableReason = project
    ? getLlmUnavailableReason(project)
    : null

  type UiAvailability = {
    state: 'available' | 'risky' | 'unavailable'
    reasons: string[]
    riskPenalty?: number
    requirements: []
  }

  function toUiAvailability(
    selection: InteractionSelectionResult,
  ): UiAvailability {
    if (selection.status === 'blocked') {
      return { state: 'unavailable', reasons: selection.reasons, requirements: [] }
    }
    if (selection.status === 'discouraged') {
      return {
        state: 'risky',
        reasons: selection.reasons,
        riskPenalty: 8,
        requirements: [],
      }
    }
    return { state: 'available', reasons: [], requirements: [] }
  }

  const availabilityMap = useMemo(() => {
    if (!project || !player || !npc || !session || !isLive)
      return new Map<string, UiAvailability>()
    const liveSession = {
      ...session,
      narrative: session.narrative ?? { flags: [] },
    }
    const map = new Map<string, UiAvailability>()
    for (const action of project.actions) {
      const evalCtx = buildContext({
        project,
        session: liveSession,
        actorId: player.id,
        targetId: npc.id,
        currentActionId: action.id,
      })
      const evaluated = evaluateInteraction(
        project,
        action,
        evalCtx,
        turns.length,
      )
      map.set(action.id, toUiAvailability(evaluated.selection))
    }
    return map
  }, [project, player, npc, session, isLive, turns.length])

  const eligibilityMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateEligibility>>()
    for (const [id, avail] of availabilityMap) {
      map.set(id, {
        eligible: avail.state !== 'unavailable',
        reasons: avail.state === 'unavailable' ? avail.reasons : [],
      } as ReturnType<typeof evaluateEligibility>)
    }
    return map
  }, [availabilityMap])

  const playerTurnCount = turns.filter((t) => t.actorId === playerId).length
  const mustOpenWithInitiative =
    isLive && playerTurnCount === 0 && !turns.some((t) => t.actorId === npcId)

  const replyContext = useMemo(() => {
    if (!project || !session || !player || !isLive) return null
    const opp = lastOpponentTurn(project, session, player.id)
    if (!opp) return null
    const action = project.actions.find((a) => a.id === opp.actionId)
    if (!action) return null
    return {
      triggerId: action.id,
      triggerName: action.name,
      lastLine: opp.renderedDialogue,
    }
  }, [project, session, player, isLive, turns])

  const { actionsByCategory, replyActions } = useMemo(() => {
    if (!project) {
      return {
        actionsByCategory: new Map<string, ActionDefinition[]>(),
        replyActions: [] as ActionDefinition[],
      }
    }
    const flat: ActionDefinition[] = []
    const masterLite = project.origin === 'master_lite'
    for (const a of project.actions.filter((x) => x.enabled)) {
      if (mustOpenWithInitiative && !a.tags.includes('initiative')) {
        continue
      }
      if (
        masterLite &&
        isLive &&
        playerTurnCount > 0 &&
        a.tags.includes('starting')
      ) {
        continue
      }
      const elig = eligibilityMap.get(a.id)
      if (isLive && elig && !elig.eligible) continue
      flat.push(a)
    }
    const { reply, other } = rankReplyActions(
      project,
      flat,
      replyContext?.triggerId ?? null,
    )
    const map = new Map<string, ActionDefinition[]>()
    for (const a of other) {
      const cat =
        project.categories.find((c) => c.id === a.categoryId)?.name ?? 'Other'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(a)
    }
    return { actionsByCategory: map, replyActions: reply }
  }, [
    project,
    eligibilityMap,
    isLive,
    mustOpenWithInitiative,
    playerTurnCount,
    replyContext?.triggerId,
  ])

  const eligibleCount = useMemo(() => {
    if (!project) return 0
    let n = 0
    const masterLite = project.origin === 'master_lite'
    for (const a of project.actions) {
      if (!a.enabled) continue
      if (mustOpenWithInitiative && !a.tags.includes('initiative')) {
        continue
      }
      if (
        masterLite &&
        isLive &&
        playerTurnCount > 0 &&
        a.tags.includes('starting')
      ) {
        continue
      }
      if (eligibilityMap.get(a.id)?.eligible) n++
    }
    return n
  }, [project, eligibilityMap, isLive, mustOpenWithInitiative, playerTurnCount])

  const rels =
    player && npc && project
      ? ensureRelationships(project, player.id, npc.id)
      : null

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns.length, sessionId])

  const requestNpcLineGeneration = useCallback(
    async (npcTurnId: string, playerTurnId: string) => {
      if (!sessionId) return
      setGeneratingTurnId(npcTurnId)
      try {
        const snap = useProjectStore.getState().project
        const sess = snap?.sessions.find((s) => s.id === sessionId)
        if (!snap || !sess) return
        const npcTurn = snap.turns.find((t) => t.id === npcTurnId)
        const playerTurn = snap.turns.find((t) => t.id === playerTurnId)
        if (!npcTurn || !playerTurn) return

        const result = await generateNpcLine(snap, sess, npcTurn, playerTurn)
        patchProject((p) => {
          const t = p.turns.find((x) => x.id === npcTurnId)
          if (!t) return
          if (result.ok) {
            t.renderedDialogue = result.text
            t.dialogueSource = 'llm'
            delete t.llmError
          } else {
            t.dialogueSource = 'template'
            delete t.llmError
            if (shouldShowLlmTurnError(result.error, p)) {
              t.llmError = result.error
            }
            if (t.templateDialogue) t.renderedDialogue = t.templateDialogue
          }
        })
      } finally {
        setGeneratingTurnId((cur) => (cur === npcTurnId ? null : cur))
      }
    },
    [patchProject, sessionId, setGeneratingTurnId],
  )

  function runRegenerateNpcLine(npcTurnId: string, playerTurnId: string) {
    patchProject((p) => {
      const t = p.turns.find((x) => x.id === npcTurnId)
      if (!t) return
      t.templateDialogue = t.templateDialogue ?? t.renderedDialogue
      t.dialogueSource = 'llm_pending'
      delete t.llmError
    })
    void requestNpcLineGeneration(npcTurnId, playerTurnId)
  }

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
    setTopicPick(null)
    setWhyActionId(null)
  }

  function requestAction(actionId: string) {
    const action = project?.actions.find((a) => a.id === actionId)
    if (action?.topicParam) {
      setTopicPick({ actionId })
      return
    }
    runAction(actionId)
  }

  function runAction(actionId: string, topicInterestId?: string) {
    if (!session || !player || !npc || !project || !isLive) return
    if (generatingTurnId) return
    setTopicPick(null)
    const storeProject = useProjectStore.getState().project!
    const freshProject = structuredClone(storeProject)
    const freshSession = freshProject.sessions.find((s) => s.id === session.id)
    if (!freshSession) return

    const runtime = createSimulationRuntime(freshProject)
    const result = runtime.performInteractionWithNpcReply({
      session: freshSession,
      playerId: player.id,
      npcId: npc.id,
      actionId,
      turnIndexStart: turns.length,
      topicInterestId,
    })

    if (!result.ok) return

    const playerTurn = result.turns[0]
    const npcTurn = result.turns.length > 1 ? result.turns[1] : undefined

    patchProject((p) => {
      const np = result.project
      p.characters = np.characters
      p.relationships = np.relationships
      p.turns = np.turns
      p.sessions = np.sessions
      p.memories = np.memories
      p.updatedAt = np.updatedAt

      const sess = p.sessions.find((s) => s.id === session.id)
      if (sess && npcTurn) {
        const stored = p.turns.find((t) => t.id === npcTurn.id)
        if (stored) {
          if (isLlmAvailable(p)) {
            stored.templateDialogue = npcTurn.renderedDialogue
            stored.dialogueSource = 'llm_pending'
          } else {
            stored.dialogueSource = 'template'
            const reason = getLlmUnavailableReason(p)
            if (reason && shouldShowLlmTurnError(reason, p)) {
              stored.llmError = reason
            }
          }
        }
      }
      if (result.sessionEnded && sess) {
        sess.status = 'ended'
        sess.endedAt = new Date().toISOString()
      }
    })

    if (
      npcTurn &&
      playerTurn &&
      isLlmAvailable(useProjectStore.getState().project!)
    ) {
      void requestNpcLineGeneration(npcTurn.id, playerTurn.id)
    }

    const last = result.turns.at(-1)
    if (last) setExpandedTurn(last.id)
  }

  function startSession(
    playerId: string,
    otherId: string,
    options?: { opening?: 'player' | 'npc' },
  ) {
    if (!playerId || !otherId || playerId === otherId) return
    const newSession: ConversationSession = {
      id: newId('session'),
      participantIds: [playerId, otherId],
      initiatorId: playerId,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active',
      narrative: { flags: [] },
    }
    const opening = options?.opening ?? 'player'

    if (opening === 'player') {
      patchProject((p) => {
        p.sessions.push(newSession)
      })
      setDockComposingNew(false)
      setOpenSessionId(newSession.id)
      setExpandedTurn(null)
      return
    }

    const freshProject = structuredClone(useProjectStore.getState().project!)
    freshProject.sessions.push(newSession)
    const runtime = createSimulationRuntime(freshProject)
    const ctx = buildContext({
      project: freshProject,
      session: newSession,
      actorId: otherId,
      targetId: playerId,
    })
    const actionId = selectOpeningInteractionForCharacter(
      freshProject,
      ctx,
      newSession.id,
      0,
    )
    if (!actionId) {
      patchProject((p) => {
        p.sessions.push(newSession)
      })
      setDockComposingNew(false)
      setOpenSessionId(newSession.id)
      setExpandedTurn(null)
      return
    }

    const result = runtime.performInteraction({
      session: newSession,
      actorId: otherId,
      targetId: playerId,
      actionId,
      turnIndex: 0,
    })
    if (!result.ok) {
      patchProject((p) => {
        p.sessions.push(newSession)
      })
      setDockComposingNew(false)
      setOpenSessionId(newSession.id)
      setExpandedTurn(null)
      return
    }

    patchProject((p) => {
      const np = result.project
      p.characters = np.characters
      p.relationships = np.relationships
      p.turns = np.turns
      p.sessions = np.sessions
      p.memories = np.memories
      p.updatedAt = np.updatedAt
    })
    setDockComposingNew(false)
    setOpenSessionId(newSession.id)
    setExpandedTurn(result.turn.id)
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
    llmUnavailableReason,
    eligibilityMap,
    availabilityMap,
    actionsByCategory,
    replyActions,
    replyContext,
    eligibleCount,
    rels,
    expandedTurn,
    setExpandedTurn,
    whyActionId,
    setWhyActionId,
    topicPick,
    setTopicPick,
    generatingTurnId,
    scrollAnchorRef,
    endSession,
    leaveChat,
    requestAction,
    runAction,
    runRegenerateNpcLine,
    startSession,
  }
}