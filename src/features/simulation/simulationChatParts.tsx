import { useMemo, useState } from 'react'
import { buildNpcPrompt, formatNpcPromptForCopy } from '../../llm/buildNpcPrompt'
import { ItemContextMenu } from '../../components/ItemContextMenu'
import { Button } from '../../components/ui/Button'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { SwitchRow } from '../../components/ui/switch-row'
import { evaluateEligibility } from '../../engine/conditions'
import { useVerticalResize } from '../../hooks/useVerticalResize'
import { isLlmAvailable } from '../../llm/generateNpcLine'
import { shouldShowLlmTurnError } from '../../llm/llmAvailability'
import { formatEmotionalStateLine } from '../../lib/emotionalFeelings'
import { emotionalChangesFromTurn } from '../../lib/emotionalStateTimeline'
import {
  ConversationEmotionalPanel,
  TurnEmotionalDeltaRow,
} from './EmotionalStateViz'
import { warmGreetThreshold } from '../../lib/moodFeeling'
import { cn, formatNum, tierLabel } from '../../lib/utils'
import type {
  ActionDefinition,
  Character,
  ConversationSession,
  ConversationTurn,
  OutcomeTier,
  Project,
} from '../../schema/entities'
import { ensureRelationships } from '../../engine/effects'

const COMPOSER_HEIGHT_KEY = 'ce.simulation.composerHeightPx'

export function EligibilityModal({
  actionId,
  eligibilityMap,
  onClose,
}: {
  actionId: string
  eligibilityMap: Map<string, ReturnType<typeof evaluateEligibility>>
  onClose: () => void
}) {
  const e = eligibilityMap.get(actionId)
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-w-md rounded-lg border border-border bg-panel p-4"
        onClick={(ev) => ev.stopPropagation()}
      >
        <h4 className="font-medium">Eligibility</h4>
        <ul className="mt-2 text-sm">
          {!e ? null : e.eligible ? (
            <li>Eligible</li>
          ) : (
            e.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)
          )}
        </ul>
        <Button className="mt-3" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
export function ChatHeader({
  youName,
  themName,
  isLive,
  turnCount,
  session,
  project,
  aiRepliesEnabled,
  onAiRepliesEnabledChange,
  playerEmotional,
  npcEmotional,
}: {
  youName: string
  themName: string
  isLive: boolean
  turnCount: number
  session: ConversationSession
  project: Project
  aiRepliesEnabled: boolean
  onAiRepliesEnabledChange: (enabled: boolean) => void
  playerEmotional?: Character['emotionalState']
  npcEmotional?: Character['emotionalState']
}) {
  const warmTh = warmGreetThreshold(project)
  const topicId = session.narrative?.topicInterestId
  const topicName = topicId
    ? project.interests.find((i) => i.id === topicId)?.name
    : undefined
  const flagLabels = (session.narrative?.flags ?? [])
    .map((id) => id)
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
          {playerEmotional
            ? ` · you: ${formatEmotionalStateLine(playerEmotional, warmTh)}`
            : ''}
          {npcEmotional
            ? ` · them: ${formatEmotionalStateLine(npcEmotional, warmTh)}`
            : ''}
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
            tooltip="When on, their lines are rewritten by Gemini after each move. Same setting as Project Settings ? AI dialogue."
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

export function ChatBubble({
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

  const emotionalDeltas = useMemo(
    () => emotionalChangesFromTurn(turn, project),
    [turn, project],
  )

  const showLlmError = shouldShowLlmTurnError(turn.llmError, project)

  const sourceTag =
    !fromYou && turn.dialogueSource === 'llm' ? (
      <span className="shrink-0 rounded bg-foreground/10 px-1.5 py-0.5 text-[9px] font-medium uppercase leading-none tracking-wide text-foreground/80">
        AI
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
        'flex w-full min-w-0',
        fromYou ? 'justify-end' : 'justify-start',
      )}
    >
      <div
        className={cn(
          'flex min-w-0 max-w-[min(85%,28rem)] flex-col gap-1.5',
          fromYou ? 'items-end' : 'items-start',
        )}
      >
        <span
          className={cn(
            'text-[10px] leading-snug text-muted-foreground',
            fromYou ? 'text-right' : 'text-left',
          )}
        >
          {caption}
        </span>
        <div
          className={cn(
            'w-full rounded-2xl border px-3 py-2 text-sm shadow-sm',
            fromYou ? 'rounded-br-md text-left' : 'rounded-bl-md',
            tierBubbleClass(turn.outcomeTier),
          )}
        >
          {bubbleBody}
        </div>
        {emotionalDeltas.length > 0 ? (
          <TurnEmotionalDeltaRow
            changes={emotionalDeltas}
            className={fromYou ? 'justify-end' : 'justify-start'}
          />
        ) : null}
        {!fromYou && showLlmError && !isGenerating ? (
          <p className="w-full text-[10px] leading-snug text-ce-negative">
            AI: {turn.llmError}
          </p>
        ) : null}
        <div
          className={cn(
            'flex w-full flex-wrap items-center gap-x-2 gap-y-1',
            fromYou ? 'justify-end' : 'justify-start',
          )}
        >
          {sourceTag}
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            score {formatNum(turn.score, { signed: true })}
          </span>
          <button
            type="button"
            className="shrink-0 text-[10px] text-foreground/80 hover:underline"
            onClick={onToggleInspect}
          >
            {expanded ? 'Hide details' : 'Details'}
          </button>
          {promptText ? (
            <>
              <button
                type="button"
                className="shrink-0 text-[10px] text-foreground/80 hover:underline"
                onClick={() => setShowPrompt((v) => !v)}
              >
                {showPrompt ? 'Hide prompt' : 'Prompt'}
              </button>
              <button
                type="button"
                className="shrink-0 text-[10px] text-foreground/80 hover:underline"
                onClick={() => void copyPrompt()}
              >
                {copyPromptLabel}
              </button>
            </>
          ) : null}
        </div>
        {showPrompt && promptText ? (
          <div className="w-full rounded-lg border border-border bg-panel p-2">
            <p className="mb-1 text-[10px] font-medium text-muted-foreground">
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
        {expanded ? (
          <div className="w-full">
            <TurnBreakdown turn={turn} />
          </div>
        ) : null}
      </div>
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
      >
        {bubble}
      </ItemContextMenu>
    )
  }

  return bubble
}

export function ChatComposer({
  speakerName,
  replyContext,
  replyActions,
  actionsByCategory,
  eligibilityMap,
  availabilityMap,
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
  compactEditLink,
  composerStorageKey,
}: {
  speakerName: string
  replyContext?: {
    triggerName: string
    lastLine: string
  } | null
  replyActions?: ActionDefinition[]
  actionsByCategory: Map<string, ActionDefinition[]>
  eligibilityMap: Map<string, ReturnType<typeof evaluateEligibility>>
  availabilityMap?: Map<
    string,
    {
      state: 'available' | 'risky' | 'unavailable'
      reasons: string[]
      riskPenalty?: number
    }
  >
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
  compactEditLink?: boolean
  composerStorageKey?: string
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
    storageKey: composerStorageKey ?? COMPOSER_HEIGHT_KEY,
    defaultPx: compactEditLink ? 120 : 144,
    minPx: 72,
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
        <p className="mb-2 text-[10px] leading-snug text-muted-foreground">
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
      {replyContext && (replyActions?.length ?? 0) > 0 ? (
        <div className="mb-3 rounded-lg border border-foreground/15 bg-panel p-2.5">
          <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-foreground/55">
            Reply to their {replyContext.triggerName}
          </p>
          <p className="mb-2 line-clamp-2 text-xs leading-relaxed text-foreground/70">
            &ldquo;{replyContext.lastLine}&rdquo;
          </p>
          <div className="flex flex-wrap gap-1.5">
            {replyActions!.map((a) => {
              const elig = eligibilityMap.get(a.id)
              const avail = availabilityMap?.get(a.id)
              const risky = avail?.state === 'risky'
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
                  ]}
                >
                  <Button
                    type="button"
                    size="sm"
                    variant={risky ? 'outline' : 'default'}
                    disabled={disabled}
                    onClick={() => onRunAction(a.id)}
                    title={a.description}
                  >
                    {a.name}
                  </Button>
                </ItemContextMenu>
              )
            })}
          </div>
        </div>
      ) : null}
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {replyContext
            ? `Other moves · ${speakerName}`
            : `Your move · ${speakerName}`}
        </span>
        {compactEditLink ? null : (
          <button
            type="button"
            className="text-[10px] text-foreground/80 hover:underline"
            onClick={onEditActions}
          >
            Edit interactions
          </button>
        )}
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
                  const avail = availabilityMap?.get(a.id)
                  const risky = avail?.state === 'risky'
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
                        variant={
                          disabled ? 'ghost' : risky ? 'outline' : 'secondary'
                        }
                        disabled={disabled}
                        onClick={() => onRunAction(a.id)}
                        title={
                          risky
                            ? 'Risky: soft requirements not fully met'
                            : undefined
                        }
                      >
                        {a.name}
                        {risky ? ' · risky' : ''}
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
      return `${actor ?? '?'}?${target ?? '?'}`
    case 'relationship_ba':
      return `${target ?? '?'}?${actor ?? '?'}`
    default:
      return who
  }
}

export function SessionInsightsPanel({
  project,
  session,
  turns,
  player,
  npc,
  rels,
  highlightTurnId,
}: {
  project: Project
  session: ConversationSession
  turns: ConversationTurn[]
  player: Character
  npc: Character
  rels: ReturnType<typeof ensureRelationships>
  highlightTurnId?: string | null
}) {
  const topicId = session.narrative?.topicInterestId
  const topicName = topicId
    ? project.interests.find((i) => i.id === topicId)?.name
    : undefined
  const sessionFlags = (session.narrative?.flags ?? [])
    .map((id) => id)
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
      .map((id) => id)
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

      <div className="mt-3 border-t border-border pt-3">
        <ConversationEmotionalPanel
          project={project}
          player={player}
          npc={npc}
          turns={turns}
          highlightTurnId={highlightTurnId}
        />
      </div>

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
          Relationship
        </h4>
        <p className="text-xs">
          You?{npc.name}: aff {formatNum(rels.ab.affinity)}, trust{' '}
          {formatNum(rels.ab.trust)}, fam {formatNum(rels.ab.familiarity)}
        </p>
        <p className="text-xs">
          {npc.name}?You: aff {formatNum(rels.ba.affinity)}, trust{' '}
          {formatNum(rels.ba.trust)}, fam {formatNum(rels.ba.familiarity)}
        </p>
        {relFlags(rels.ab, `${player.name}?${npc.name} flags`)}
        {relFlags(rels.ba, `${npc.name}?${player.name} flags`)}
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
                  {evt.change.field}: {formatNum(evt.change.before)} ?{' '}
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

export function PastSessionRow({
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

export function TurnBreakdown({
  turn,
}: {
  turn: ConversationTurn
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
      {turn.selection && (
        <p className="mt-2 text-muted-foreground">
          Selection: {turn.selection.status}
        </p>
      )}
      {turn.execution && (
        <p className="mt-2 text-muted-foreground">
          Execution score: {formatNum(turn.execution.score)} (
          {turn.execution.outcomeTier})
        </p>
      )}
      {turn.reaction && (
        <p className="mt-2">
          Reaction: <span className="font-medium">{turn.reaction.outcome}</span>
          {` (disposition ${formatNum(turn.reaction.disposition)})`}
        </p>
      )}
      {(turn.effectResolutions?.length ?? 0) > 0 && (
        <>
          <p className="mt-2 font-medium">Effect resolution</p>
          <ul>
            {turn.effectResolutions!.map((er, i) => (
              <li key={i}>
                {er.who}.{er.field}: Δ {formatNum(er.finalDelta)} (
                {formatNum(er.before)} → {formatNum(er.after)})
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
