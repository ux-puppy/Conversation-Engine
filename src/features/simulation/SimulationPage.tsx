import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildNpcPrompt, formatNpcPromptForCopy } from '../../llm/buildNpcPrompt'
import { useNavigate } from 'react-router-dom'
import { ItemContextMenu } from '../../components/ItemContextMenu'
import { Button } from '../../components/ui/Button'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { SwitchRow } from '../../components/ui/switch-row'
import { applyConversationState } from '../../engine/applyConversationState'
import { buildEvalContext } from '../../engine/context'
import { evaluateEligibility } from '../../engine/conditions'
import { ensureRelationships } from '../../engine/effects'
import { resolvePlayerTurnWithNpcReply } from '../../engine/playerTurnWithReply'
import { cn, formatNum, tierLabel } from '../../lib/utils'
import { newId } from '../../schema/ids'
import type {
  ActionDefinition,
  Character,
  ConversationSession,
  ConversationTurn,
  OutcomeTier,
  Project,
} from '../../schema/entities'
import { useVerticalResize } from '../../hooks/useVerticalResize'
import {
  generateNpcLine,
  getLlmUnavailableReason,
  isLlmAvailable,
} from '../../llm/generateNpcLine'
import { useProjectStore } from '../../store/projectStore'

const COMPOSER_HEIGHT_KEY = 'ce.simulation.composerHeightPx'

export function SimulationPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const navigate = useNavigate()
  const [initiatorId, setInitiatorId] = useState<string>('')
  const [targetId, setTargetId] = useState<string>('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [expandedTurn, setExpandedTurn] = useState<string | null>(null)
  const [whyActionId, setWhyActionId] = useState<string | null>(null)
  const [topicPick, setTopicPick] = useState<{
    actionId: string
  } | null>(null)
  const [generatingTurnId, setGeneratingTurnId] = useState<string | null>(null)

  const active = project?.characters.filter((c) => c.status === 'active') ?? []

  const session = useMemo(
    () => project?.sessions.find((s) => s.id === sessionId),
    [project, sessionId],
  )

  const turns = useMemo(
    () =>
      project?.turns
        .filter((t) => t.sessionId === sessionId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)) ?? [],
    [project, sessionId],
  )

  const playerId = session?.initiatorId ?? initiatorId
  const npcId =
    session?.participantIds.find((id) => id !== session.initiatorId) ??
    targetId

  const player = project?.characters.find((c) => c.id === playerId)
  const npc = project?.characters.find((c) => c.id === npcId)

  const isLive = session?.status === 'active'

  const llmUnavailableReason = project
    ? getLlmUnavailableReason(project)
    : null

  const eligibilityMap = useMemo(() => {
    if (!project || !player || !npc || !isLive)
      return new Map<string, ReturnType<typeof evaluateEligibility>>()
    const liveSession = {
      ...session,
      narrative: session.narrative ?? { flags: [] },
    }
    const map = new Map<string, ReturnType<typeof evaluateEligibility>>()
    for (const action of project.actions) {
      const evalCtx = buildEvalContext({
        project,
        session: liveSession,
        actorId: player.id,
        targetId: npc.id,
        currentActionId: action.id,
      })
      map.set(action.id, evaluateEligibility(action, evalCtx))
    }
    return map
  }, [project, player, npc, turns, isLive, playerId, session])

  const playerTurnCount = turns.filter((t) => t.actorId === playerId).length

  const actionsByCategory = useMemo(() => {
    if (!project) return new Map<string, ActionDefinition[]>()
    const map = new Map<string, ActionDefinition[]>()
    for (const a of project.actions.filter((x) => x.enabled)) {
      if (isLive && playerTurnCount === 0 && !a.tags.includes('initiative')) {
        continue
      }
      const elig = eligibilityMap.get(a.id)
      if (isLive && elig && !elig.eligible) continue
      const cat =
        project.categories.find((c) => c.id === a.categoryId)?.name ?? 'Other'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(a)
    }
    return map
  }, [project, eligibilityMap, isLive, playerTurnCount])

  const eligibleCount = useMemo(() => {
    if (!project) return 0
    let n = 0
    for (const a of project.actions) {
      if (!a.enabled) continue
      if (isLive && playerTurnCount === 0 && !a.tags.includes('initiative')) {
        continue
      }
      if (eligibilityMap.get(a.id)?.eligible) n++
    }
    return n
  }, [project, eligibilityMap, isLive, playerTurnCount])

  const scrollAnchorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns.length, sessionId])

  if (!project) return null

  function startSession() {
    if (!initiatorId || !targetId || initiatorId === targetId) return
    const newSession: ConversationSession = {
      id: newId('session'),
      participantIds: [initiatorId, targetId],
      initiatorId,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active',
      narrative: { flags: [] },
    }
    patchProject((p) => {
      p.sessions.push(newSession)
    })
    setSessionId(newSession.id)
    setExpandedTurn(null)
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
    setSessionId(null)
    setExpandedTurn(null)
  }

  function requestAction(actionId: string) {
    const action = project?.actions.find((a) => a.id === actionId)
    if (action?.topicParam) {
      setTopicPick({ actionId })
      return
    }
    runAction(actionId)
  }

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
            t.llmError = result.error
            if (t.templateDialogue) t.renderedDialogue = t.templateDialogue
          }
        })
      } finally {
        setGeneratingTurnId((cur) => (cur === npcTurnId ? null : cur))
      }
    },
    [patchProject, sessionId],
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

  function runAction(actionId: string, topicInterestId?: string) {
    if (!session || !player || !npc || !project || !isLive) return
    if (generatingTurnId) return
    setTopicPick(null)
    const freshProject = useProjectStore.getState().project!
    const freshSession = freshProject.sessions.find((s) => s.id === session.id)
    if (!freshSession) return

    const result = resolvePlayerTurnWithNpcReply({
      project: freshProject,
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
      applyConversationState(p, result.finalState)
      const sess = p.sessions.find((s) => s.id === session.id)
      if (sess) sess.narrative = result.updatedSession.narrative
      for (const turn of result.turns) {
        const stored = { ...turn }
        if (npcTurn && turn.id === npcTurn.id) {
          if (isLlmAvailable(p)) {
            stored.templateDialogue = turn.renderedDialogue
            stored.dialogueSource = 'llm_pending'
          } else {
            stored.dialogueSource = 'template'
            const reason = getLlmUnavailableReason(p)
            if (reason) stored.llmError = reason
          }
        }
        p.turns.push(stored)
        sess?.turnIds.push(stored.id)
      }
      p.memories.push(...result.memories)
      if (result.sessionEnded && sess) {
        sess.status = 'ended'
        sess.endedAt = new Date().toISOString()
      }
    })

    if (npcTurn && playerTurn && isLlmAvailable(useProjectStore.getState().project!)) {
      void requestNpcLineGeneration(npcTurn.id, playerTurn.id)
    }

    const last = result.turns.at(-1)
    if (last) setExpandedTurn(last.id)
  }

  const rels =
    player && npc ? ensureRelationships(project, player.id, npc.id) : null

  const pastSessions = [...project.sessions].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Simulation</h2>
        {session && (
          <div className="flex flex-wrap gap-2">
            {!isLive && (
              <span className="self-center text-xs text-muted-foreground">
                Ended · read-only
              </span>
            )}
            {isLive && (
              <Button size="sm" variant="secondary" onClick={endSession}>
                End conversation
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if (isLive) endSession()
                leaveChat()
                setInitiatorId(session.initiatorId)
                setTargetId(
                  session.participantIds.find(
                    (id) => id !== session.initiatorId,
                  ) ?? targetId,
                )
              }}
            >
              New chat
            </Button>
            <Button size="sm" variant="ghost" onClick={leaveChat}>
              Close
            </Button>
          </div>
        )}
      </div>

      {!session ? (
        <div className="grid flex-1 gap-4 lg:grid-cols-3 lg:items-start">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-panel p-4">
              <InspectorSelect
                className="min-w-[180px]"
                label="Initiator"
                allowEmpty
                emptyLabel="Select…"
                value={initiatorId}
                options={active.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                onChange={setInitiatorId}
              />
              <InspectorSelect
                className="min-w-[180px]"
                label="Target"
                allowEmpty
                emptyLabel="Select…"
                value={targetId}
                options={active.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                onChange={setTargetId}
              />
              <Button onClick={startSession}>Start conversation</Button>
            </div>

            <section className="rounded-lg border border-border bg-panel p-3">
              <h3 className="mb-2 text-sm font-medium">Recent conversations</h3>
              {pastSessions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No chats yet. Pick two characters to begin.
                </p>
              ) : (
                <ul className="space-y-1">
                  {pastSessions.slice(0, 12).map((s) => (
                    <PastSessionRow
                      key={s.id}
                      session={s}
                      project={project}
                      selected={false}
                      onOpen={() => {
                        setSessionId(s.id)
                        setExpandedTurn(null)
                      }}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="rounded-lg border border-border bg-panel p-3 text-sm text-muted-foreground">
            <p>
              You play as the initiator. Each action you send gets an automatic
              reply from the other character.
            </p>
          </aside>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-3">
          <div className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-panel lg:col-span-2">
            <ChatHeader
              youName={player?.name ?? 'You'}
              themName={npc?.name ?? '…'}
              isLive={isLive}
              turnCount={turns.length}
              session={session}
              project={project}
              aiRepliesEnabled={project.settings.llm.enabled}
              onAiRepliesEnabledChange={(enabled) =>
                patchProject((p) => {
                  p.settings.llm.enabled = enabled
                })
              }
            />
            <OverlayScrollArea
              className="min-h-0 flex-1"
              viewportClassName="px-3 py-4"
            >
              {turns.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground">
                  {isLive
                    ? 'Say something — choose an action below.'
                    : 'This conversation has no messages.'}
                </p>
              ) : (
                <div className="space-y-4">
                  {turns.map((t, i) => (
                    <ChatBubble
                      key={t.id}
                      turn={t}
                      project={project}
                      session={session}
                      initiatorId={session.initiatorId}
                      priorTurn={i > 0 ? turns[i - 1] : undefined}
                      expanded={expandedTurn === t.id}
                      isGenerating={
                        generatingTurnId === t.id ||
                        t.dialogueSource === 'llm_pending'
                      }
                      pairedPlayerTurn={
                        t.actorId !== session.initiatorId && i > 0
                          ? turns[i - 1]
                          : undefined
                      }
                      onRegenerateNpcLine={
                        t.actorId !== session.initiatorId &&
                        i > 0 &&
                        turns[i - 1]!.actorId === session.initiatorId
                          ? () =>
                              runRegenerateNpcLine(t.id, turns[i - 1]!.id)
                          : undefined
                      }
                      onToggleInspect={() =>
                        setExpandedTurn(expandedTurn === t.id ? null : t.id)
                      }
                    />
                  ))}
                </div>
              )}
              <div ref={scrollAnchorRef} className="h-px" aria-hidden />
            </OverlayScrollArea>

            {isLive ? (
              <ChatComposer
                speakerName={player?.name ?? 'You'}
                actionsByCategory={actionsByCategory}
                eligibilityMap={eligibilityMap}
                eligibleCount={eligibleCount}
                actionsLocked={generatingTurnId !== null}
                llmStatusNote={
                  isLive
                    ? llmUnavailableReason
                      ? `NPC lines use templates only: ${llmUnavailableReason}`
                      : 'Their replies are AI-rewritten after each move (look for the AI tag).'
                    : null
                }
                onRunAction={requestAction}
                topicPick={topicPick}
                onPickTopic={(interestId) =>
                  topicPick && runAction(topicPick.actionId, interestId)
                }
                onCancelTopicPick={() => setTopicPick(null)}
                project={project}
                onWhyAction={setWhyActionId}
                onEditActions={() => navigate('/interactions')}
              />
            ) : (
              <div className="border-t border-border px-3 py-2 text-center text-xs text-muted-foreground">
                Conversation ended. Open <strong>New chat</strong> to continue
                with the same pair.
              </div>
            )}
          </div>

          <aside className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-panel">
            {session && player && npc && rels ? (
              <SessionInsightsPanel
                project={project}
                session={session}
                turns={turns}
                player={player}
                npc={npc}
                rels={rels}
              />
            ) : null}
          </aside>
        </div>
      )}

      {whyActionId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setWhyActionId(null)}
        >
          <div
            className="max-w-md rounded-lg border border-border bg-panel p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-medium">Eligibility</h4>
            <ul className="mt-2 text-sm">
              {(() => {
                const e = eligibilityMap.get(whyActionId)
                if (!e) return null
                if (e.eligible) return <li>Eligible</li>
                return e.reasons.map((r: string, i: number) => (
                  <li key={i}>{r}</li>
                ))
              })()}
            </ul>
            <Button
              className="mt-3"
              size="sm"
              onClick={() => setWhyActionId(null)}
            >
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function ChatHeader({
  youName,
  themName,
  isLive,
  turnCount,
  session,
  project,
  aiRepliesEnabled,
  onAiRepliesEnabledChange,
}: {
  youName: string
  themName: string
  isLive: boolean
  turnCount: number
  session: ConversationSession
  project: Project
  aiRepliesEnabled: boolean
  onAiRepliesEnabledChange: (enabled: boolean) => void
}) {
  const topicId = session.narrative?.topicInterestId
  const topicName = topicId
    ? project.interests.find((i) => i.id === topicId)?.name
    : undefined
  const flagLabels = (session.narrative?.flags ?? [])
    .map((id) => project.narrativeFlags.find((f) => f.id === id)?.name ?? id)
    .filter(Boolean)
  return (
    <div className="flex items-center gap-3 border-b border-border px-4 py-3">
      <div className="flex -space-x-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-panel-elevated text-sm font-medium">
          {youName.slice(0, 1)}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-panel-elevated text-sm font-medium">
          {themName.slice(0, 1)}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {youName}{' '}
          <span className="font-normal text-muted-foreground">with</span>{' '}
          {themName}
        </p>
        <p className="text-xs text-muted-foreground">
          {turnCount} message{turnCount === 1 ? '' : 's'}
          {isLive ? ' · live · your turn' : ' · ended'}
          {topicName ? ` · topic: ${topicName}` : ''}
          {flagLabels.length
            ? ` · ${flagLabels.join(', ')}`
            : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {isLive ? (
          <SwitchRow
            compact
            className="min-w-[9.5rem] shrink-0 px-2"
            label="AI replies"
            tooltip="When on, their lines are rewritten by Gemini after each move. Same setting as Project Settings → AI dialogue."
            checked={aiRepliesEnabled}
            onCheckedChange={onAiRepliesEnabledChange}
          />
        ) : null}
        {isLive ? (
          <span className="h-2 w-2 shrink-0 rounded-full bg-ce-positive" />
        ) : null}
      </div>
    </div>
  )
}

function tierBubbleClass(tier: OutcomeTier) {
  switch (tier) {
    case 'very_positive':
    case 'positive':
      return 'border-ce-positive/40 bg-ce-positive/10'
    case 'negative':
      return 'border-ce-negative/40 bg-ce-negative/10'
    default:
      return 'border-border bg-panel-elevated'
  }
}

function ChatBubble({
  turn,
  project,
  session,
  initiatorId,
  priorTurn,
  expanded,
  isGenerating,
  pairedPlayerTurn,
  onRegenerateNpcLine,
  onToggleInspect,
}: {
  turn: ConversationTurn
  project: Project
  session: ConversationSession
  initiatorId: string
  priorTurn?: ConversationTurn
  expanded: boolean
  isGenerating?: boolean
  pairedPlayerTurn?: ConversationTurn
  onRegenerateNpcLine?: () => void
  onToggleInspect: () => void
}) {
  const [showPrompt, setShowPrompt] = useState(false)
  const [copyPromptLabel, setCopyPromptLabel] = useState('Copy prompt')

  const promptText = useMemo(() => {
    if (turn.actorId === initiatorId || !pairedPlayerTurn) return null
    try {
      return formatNpcPromptForCopy(
        buildNpcPrompt(project, session, turn, pairedPlayerTurn),
      )
    } catch {
      return null
    }
  }, [turn, initiatorId, pairedPlayerTurn, project, session])

  async function copyPrompt() {
    if (!promptText) return
    try {
      await navigator.clipboard.writeText(promptText)
      setCopyPromptLabel('Copied')
      setTimeout(() => setCopyPromptLabel('Copy prompt'), 1500)
    } catch {
      setCopyPromptLabel('Copy failed')
      setTimeout(() => setCopyPromptLabel('Copy prompt'), 2000)
    }
  }
  const speaker = project.characters.find((c) => c.id === turn.actorId)
  const action = project.actions.find((a) => a.id === turn.actionId)
  const priorAction = priorTurn
    ? project.actions.find((a) => a.id === priorTurn.actionId)
    : undefined
  const fromYou = turn.actorId === initiatorId

  const caption = fromYou
    ? `You · ${action?.name ?? 'Action'} · ${tierLabel(turn.outcomeTier)}`
    : `${speaker?.name ?? 'They'} · reply to your ${priorAction?.name ?? 'move'} · ${tierLabel(turn.outcomeTier)}`

  const sourceTag =
    !fromYou && turn.dialogueSource === 'llm' ? (
      <span className="rounded bg-foreground/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-foreground/80">
        AI
      </span>
    ) : !fromYou &&
      (turn.dialogueSource === 'template' || Boolean(turn.llmError)) ? (
      <span
        className="cursor-help rounded bg-muted px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground"
        title={turn.llmError ?? 'Template line (AI unavailable)'}
      >
        template
      </span>
    ) : null

  const bubbleBody = isGenerating ? (
    <p className="leading-relaxed text-muted-foreground italic animate-pulse">
      typing… (Gemini can take up to a minute)
    </p>
  ) : (
    <p className="leading-relaxed text-foreground">{turn.renderedDialogue}</p>
  )

  const bubble = (
    <div
      className={cn(
        'flex flex-col gap-1',
        fromYou ? 'items-end' : 'items-start',
      )}
    >
      <span className="px-1 text-[10px] text-muted-foreground">{caption}</span>
      <div
        className={cn(
          'max-w-[min(85%,28rem)] rounded-2xl border px-3 py-2 text-sm shadow-sm',
          fromYou ? 'rounded-br-md' : 'rounded-bl-md',
          tierBubbleClass(turn.outcomeTier),
        )}
      >
        {bubbleBody}
      </div>
      {!fromYou && turn.llmError && !isGenerating ? (
        <p className="max-w-[min(85%,28rem)] px-1 text-[10px] text-ce-negative">
          AI: {turn.llmError}
        </p>
      ) : null}
      <div
        className={cn(
          'flex items-center gap-2 px-1',
          fromYou ? 'flex-row-reverse' : 'flex-row',
        )}
      >
        {sourceTag}
        <span className="text-[10px] text-muted-foreground">
          score {formatNum(turn.score, { signed: true })}
        </span>
        <button
          type="button"
          className="text-[10px] text-foreground/80 hover:underline"
          onClick={onToggleInspect}
        >
          {expanded ? 'Hide details' : 'Details'}
        </button>
        {promptText ? (
          <>
            <button
              type="button"
              className="text-[10px] text-foreground/80 hover:underline"
              onClick={() => setShowPrompt((v) => !v)}
            >
              {showPrompt ? 'Hide prompt' : 'Prompt'}
            </button>
            <button
              type="button"
              className="text-[10px] text-foreground/80 hover:underline"
              onClick={() => void copyPrompt()}
            >
              {copyPromptLabel}
            </button>
          </>
        ) : null}
      </div>
      {showPrompt && promptText ? (
        <div
          className={cn(
            'w-full max-w-md rounded-lg border border-border bg-panel p-2',
            fromYou ? 'self-end' : 'self-start',
          )}
        >
          <p className="mb-1 px-1 text-[10px] font-medium text-muted-foreground">
            Gemini prompt (same as sent for this reply)
          </p>
          <OverlayScrollArea
            layout="flow"
            className="max-h-48"
            viewportClassName="p-2"
          >
            <pre className="whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed text-foreground/90">
              {promptText}
            </pre>
          </OverlayScrollArea>
        </div>
      ) : null}
      {expanded && (
        <div
          className={cn(
            'w-full max-w-md',
            fromYou ? 'self-end' : 'self-start',
          )}
        >
          <TurnBreakdown turn={turn} project={project} />
        </div>
      )}
    </div>
  )

  const contextItems: {
    id: string
    label: string
    disabled?: boolean
    onSelect: () => void
  }[] = []
  if (!fromYou && promptText) {
    contextItems.push({
      id: 'copy-prompt',
      label: 'Copy prompt',
      onSelect: () => void copyPrompt(),
    })
  }
  if (
    !fromYou &&
    onRegenerateNpcLine &&
    pairedPlayerTurn &&
    isLlmAvailable(project)
  ) {
    contextItems.push({
      id: 'regenerate',
      label: isGenerating ? 'Generating…' : 'Regenerate line',
      disabled: isGenerating,
      onSelect: onRegenerateNpcLine,
    })
  }

  if (contextItems.length > 0) {
    return (
      <ItemContextMenu
        label={`${speaker?.name ?? 'NPC'} line`}
        items={contextItems}
        asChild={false}
      >
        {bubble}
      </ItemContextMenu>
    )
  }

  return bubble
}

function ChatComposer({
  speakerName,
  actionsByCategory,
  eligibilityMap,
  eligibleCount,
  actionsLocked,
  llmStatusNote,
  onRunAction,
  onWhyAction,
  onEditActions,
  project,
  topicPick,
  onPickTopic,
  onCancelTopicPick,
}: {
  speakerName: string
  actionsByCategory: Map<string, ActionDefinition[]>
  eligibilityMap: Map<string, ReturnType<typeof evaluateEligibility>>
  eligibleCount: number
  actionsLocked?: boolean
  llmStatusNote?: string | null
  onRunAction: (actionId: string) => void
  onWhyAction: (actionId: string) => void
  onEditActions: () => void
  project: Project
  topicPick: { actionId: string } | null
  onPickTopic: (interestId: string) => void
  onCancelTopicPick: () => void
}) {
  const pickAction = topicPick
    ? project.actions.find((a) => a.id === topicPick.actionId)
    : null
  const interestOptions = (pickAction?.topicParam?.filterTags
    ? project.interests.filter((i) =>
        pickAction.topicParam!.filterTags!.some((t) => i.tags.includes(t)),
      )
    : project.interests
  ).filter((i) => i.enabled)

  const { heightPx: listHeightPx, onResizePointerDown } = useVerticalResize({
    storageKey: COMPOSER_HEIGHT_KEY,
    defaultPx: 144,
    minPx: 96,
    maxPx: Math.min(560, Math.round(window.innerHeight * 0.55)),
  })

  return (
    <div className="flex shrink-0 flex-col border-t border-border bg-editor-shell/50">
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize action list"
        className="flex h-2 shrink-0 cursor-ns-resize items-center justify-center border-b border-border/60 hover:bg-panel-elevated/40"
        onMouseDown={(e) => {
          e.preventDefault()
          onResizePointerDown(e.clientY)
        }}
      >
        <span className="h-0.5 w-10 rounded-full bg-border" aria-hidden />
      </div>
      <div className="px-3 py-3">
      {llmStatusNote ? (
        <p
          className={cn(
            'mb-2 text-[10px] leading-snug',
            llmStatusNote.startsWith('NPC lines use templates')
              ? 'text-ce-warning'
              : 'text-muted-foreground',
          )}
        >
          {llmStatusNote}
        </p>
      ) : null}
      {topicPick && pickAction && (
        <div className="mb-3 rounded border border-border bg-panel p-2">
          <p className="mb-2 text-xs font-medium">
            Choose a topic for “{pickAction.name}”
          </p>
          <OverlayScrollArea
            layout="flow"
            className="max-h-40"
            viewportClassName="flex flex-wrap gap-1.5"
          >
            {interestOptions.map((i) => (
              <Button
                key={i.id}
                size="sm"
                variant="secondary"
                onClick={() => onPickTopic(i.id)}
              >
                {i.name}
              </Button>
            ))}
          </OverlayScrollArea>
          <button
            type="button"
            className="mt-2 text-[10px] text-muted-foreground hover:underline"
            onClick={onCancelTopicPick}
          >
            Cancel
          </button>
        </div>
      )}
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Your move · {speakerName}
        </span>
        <button
          type="button"
          className="text-[10px] text-foreground/80 hover:underline"
          onClick={onEditActions}
        >
          Edit interactions
        </button>
      </div>
      {actionsLocked ? (
        <p className="mb-2 text-xs text-muted-foreground">
          Waiting for their reply…
        </p>
      ) : null}
      {eligibleCount === 0 ? (
        <p className="text-xs text-muted-foreground">
          No eligible actions — adjust state or end the chat.
        </p>
      ) : (
        <OverlayScrollArea
          layout="flow"
          className="min-h-0"
          hostStyle={{ height: listHeightPx, maxHeight: listHeightPx }}
          viewportClassName="h-full space-y-2"
        >
          {[...actionsByCategory.entries()].map(([cat, actions]) => (
            <div key={cat}>
              <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                {cat}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {actions.map((a) => {
                  const elig = eligibilityMap.get(a.id)
                  const disabled = actionsLocked || !elig?.eligible
                  return (
                    <ItemContextMenu
                      key={a.id}
                      label={a.name}
                      items={[
                        {
                          id: 'run',
                          label: 'Send',
                          disabled,
                          onSelect: () => onRunAction(a.id),
                        },
                        {
                          id: 'why',
                          label: 'Why not eligible?',
                          disabled: !disabled,
                          onSelect: () => onWhyAction(a.id),
                        },
                        {
                          id: 'edit',
                          label: 'Edit in Interactions',
                          onSelect: onEditActions,
                        },
                      ]}
                    >
                      <Button
                        size="sm"
                        variant={disabled ? 'ghost' : 'secondary'}
                        disabled={disabled}
                        onClick={() => onRunAction(a.id)}
                      >
                        {a.name}
                      </Button>
                    </ItemContextMenu>
                  )
                })}
              </div>
            </div>
          ))}
        </OverlayScrollArea>
      )}
      </div>
    </div>
  )
}

function resolveChangeWhoLabel(
  who: string,
  turn: ConversationTurn,
  project: Project,
): string {
  const actor = project.characters.find((c) => c.id === turn.actorId)?.name
  const target = project.characters.find((c) => c.id === turn.targetId)?.name
  switch (who) {
    case 'actor':
      return actor ?? 'actor'
    case 'target':
      return target ?? 'target'
    case 'relationship_ab':
      return `${actor ?? '?'}→${target ?? '?'}`
    case 'relationship_ba':
      return `${target ?? '?'}→${actor ?? '?'}`
    default:
      return who
  }
}

function SessionInsightsPanel({
  project,
  session,
  turns,
  player,
  npc,
  rels,
}: {
  project: Project
  session: ConversationSession
  turns: ConversationTurn[]
  player: Character
  npc: Character
  rels: ReturnType<typeof ensureRelationships>
}) {
  const topicId = session.narrative?.topicInterestId
  const topicName = topicId
    ? project.interests.find((i) => i.id === topicId)?.name
    : undefined
  const sessionFlags = (session.narrative?.flags ?? [])
    .map((id) => project.narrativeFlags.find((f) => f.id === id)?.name ?? id)
    .filter(Boolean)

  const tierCounts = useMemo(() => {
    const counts = { negative: 0, neutral: 0, positive: 0, very_positive: 0 }
    for (const t of turns) counts[t.outcomeTier] += 1
    return counts
  }, [turns])

  const avgScore =
    turns.length > 0
      ? turns.reduce((s, t) => s + t.score, 0) / turns.length
      : null

  const aiLines = turns.filter(
    (t) => t.actorId !== session.initiatorId && t.dialogueSource === 'llm',
  ).length
  const templateLines = turns.filter(
    (t) =>
      t.actorId !== session.initiatorId &&
      (t.dialogueSource === 'template' || !t.dialogueSource),
  ).length

  const sessionMemories = useMemo(() => {
    const participants = new Set(session.participantIds)
    const start = new Date(session.startedAt).getTime()
    const end = session.endedAt
      ? new Date(session.endedAt).getTime()
      : Number.POSITIVE_INFINITY
    return project.memories
      .filter((m) => {
        const t = new Date(m.createdAt).getTime()
        if (t < start || t > end) return false
        if (!participants.has(m.ownerCharacterId)) return false
        if (
          m.relatedCharacterId &&
          !participants.has(m.relatedCharacterId)
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [project.memories, session])

  const changeFeed = useMemo(
    () =>
      turns.flatMap((turn, index) => {
        const action = project.actions.find((a) => a.id === turn.actionId)
        const speaker =
          project.characters.find((c) => c.id === turn.actorId)?.name ??
          'Someone'
        return turn.stateChanges.map((change) => ({
          turnKey: turn.id,
          index: index + 1,
          speaker,
          actionName: action?.name ?? 'Action',
          tier: turn.outcomeTier,
          score: turn.score,
          change,
        }))
      }),
    [turns, project],
  )

  const relFlags = (rels: { narrativeFlags: string[] }, label: string) => {
    const names = rels.narrativeFlags
      .map((id) => project.narrativeFlags.find((f) => f.id === id)?.name ?? id)
      .filter(Boolean)
    if (!names.length) return null
    return (
      <p className="text-[10px] text-muted-foreground">
        {label}: {names.join(', ')}
      </p>
    )
  }

  return (
    <OverlayScrollArea className="min-h-0 flex-1" viewportClassName="p-3">
      <h3 className="text-sm font-medium">Session insights</h3>
      <p className="mt-1 text-[10px] text-muted-foreground">
        {session.status === 'active' ? 'Live' : 'Ended'} · {turns.length} turn
        {turns.length === 1 ? '' : 's'}
        {avgScore != null
          ? ` · avg score ${formatNum(avgScore, { signed: true })}`
          : ''}
      </p>

      <section className="mt-3 space-y-1 border-t border-border pt-3">
        <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Outcomes
        </h4>
        <p className="text-xs">
          {tierCounts.very_positive} very positive · {tierCounts.positive}{' '}
          positive · {tierCounts.neutral} neutral · {tierCounts.negative}{' '}
          negative
        </p>
        <p className="text-[10px] text-muted-foreground">
          Their lines: {aiLines} AI · {templateLines} template
          {topicName ? ` · Topic: ${topicName}` : ''}
        </p>
        {sessionFlags.length ? (
          <p className="text-[10px] text-muted-foreground">
            Session flags: {sessionFlags.join(', ')}
          </p>
        ) : null}
      </section>

      <section className="mt-3 space-y-1 border-t border-border pt-3">
        <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Characters
        </h4>
        <p className="text-xs">
          {player.name}: mood {formatNum(player.emotionalState.mood)}, energy{' '}
          {formatNum(player.emotionalState.energy)}, social{' '}
          {formatNum(player.emotionalState.socialBattery)}
        </p>
        <p className="text-xs">
          {npc.name}: mood {formatNum(npc.emotionalState.mood)}, energy{' '}
          {formatNum(npc.emotionalState.energy)}, social{' '}
          {formatNum(npc.emotionalState.socialBattery)}
        </p>
      </section>

      <section className="mt-3 space-y-1 border-t border-border pt-3">
        <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Relationship
        </h4>
        <p className="text-xs">
          You→{npc.name}: aff {formatNum(rels.ab.affinity)}, trust{' '}
          {formatNum(rels.ab.trust)}, fam {formatNum(rels.ab.familiarity)}
        </p>
        <p className="text-xs">
          {npc.name}→You: aff {formatNum(rels.ba.affinity)}, trust{' '}
          {formatNum(rels.ba.trust)}, fam {formatNum(rels.ba.familiarity)}
        </p>
        {relFlags(rels.ab, `${player.name}→${npc.name} flags`)}
        {relFlags(rels.ba, `${npc.name}→${player.name} flags`)}
      </section>

      <section className="mt-3 border-t border-border pt-3">
        <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          State changes
        </h4>
        {changeFeed.length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">No changes yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {changeFeed.map((evt, i) => (
              <li
                key={`${evt.turnKey}-${evt.change.field}-${i}`}
                className="rounded-md border border-border/60 bg-panel-elevated/50 px-2 py-1.5 text-[10px]"
              >
                <p className="font-medium text-foreground/90">
                  Turn {evt.index}: {evt.speaker} · {evt.actionName} ·{' '}
                  {tierLabel(evt.tier)} ({formatNum(evt.score, { signed: true })})
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {resolveChangeWhoLabel(evt.change.who, turns[evt.index - 1]!, project)}.
                  {evt.change.field}: {formatNum(evt.change.before)} →{' '}
                  {formatNum(evt.change.after)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-3 border-t border-border pt-3 pb-1">
        <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Memories formed
        </h4>
        {sessionMemories.length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">
            No memories from this chat yet.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {sessionMemories.map((m) => {
              const owner = project.characters.find(
                (c) => c.id === m.ownerCharacterId,
              )?.name
              return (
                <li
                  key={m.id}
                  className="rounded-md border border-border/60 px-2 py-1.5 text-[10px]"
                >
                  <p className="text-muted-foreground">{owner ?? 'Someone'}</p>
                  <p className="text-foreground/90">{m.content}</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </OverlayScrollArea>
  )
}

function PastSessionRow({
  session,
  project,
  selected,
  onOpen,
}: {
  session: ConversationSession
  project: Project
  selected: boolean
  onOpen: () => void
}) {
  const a = project.characters.find((c) => c.id === session.participantIds[0])
  const b = project.characters.find((c) => c.id === session.participantIds[1])
  const label = `${a?.name ?? '?'} & ${b?.name ?? '?'}`

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs',
          selected
            ? 'bg-panel-elevated text-foreground'
            : 'text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground',
        )}
      >
        <span className="min-w-0 truncate font-medium">{label}</span>
        <span className="shrink-0 text-[10px]">
          {session.turnIds.length} · {session.status}
        </span>
      </button>
    </li>
  )
}

function TurnBreakdown({
  turn,
  project,
}: {
  turn: ConversationTurn
  project: Project
}) {
  return (
    <div className="mt-1 rounded-lg bg-panel-elevated p-2 text-xs">
      <p className="font-medium">Score breakdown</p>
      <ul>
        {turn.scoreBreakdown.map((b, i) => (
          <li key={i}>
            {b.component}: {formatNum(b.amount, { signed: true })}
            {b.detail ? ` (${b.detail})` : ''}
          </li>
        ))}
      </ul>
      <p className="mt-2 font-medium">State changes</p>
      <ul>
        {turn.stateChanges.map((c, i) => (
          <li key={i}>
            {c.who}.{c.field}: {formatNum(c.before)} → {formatNum(c.after)}
          </li>
        ))}
      </ul>
      {turn.matchedRuleIds.length > 0 && (
        <>
          <p className="mt-2 font-medium">Matched rules</p>
          <ul>
            {turn.matchedRuleIds.map((id) => (
              <li key={id}>
                {project.rules.find((r) => r.id === id)?.name ?? id}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}