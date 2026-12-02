import { CaretDown } from '@phosphor-icons/react'
import { useMemo, useState, type ReactNode } from 'react'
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
import { formatEffectFieldLabel } from '../../lib/effectFieldLabels'
import {
  enabledRelationshipProperties,
  relationshipPropertyLabel,
} from '../../lib/relationshipProperties'
import { COMPONENT_CAP_LABELS } from '../settings/settingsLabels'
import type { Relationship } from '../../schema/entities'
import { emotionalChangesFromTurn } from '../../lib/emotionalStateTimeline'
import {
  ConversationEmotionalPanel,
  TurnEmotionalDeltaRow,
} from './EmotionalStateViz'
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
/** Fixed width for expanded turn score / state panel (independent of bubble text width). */
const TURN_BREAKDOWN_PANEL_CLASS = 'w-80 max-w-full shrink-0'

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
            ? ` · you: ${formatEmotionalStateLine(playerEmotional)}`
            : ''}
          {npcEmotional
            ? ` · them: ${formatEmotionalStateLine(npcEmotional)}`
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
  const action = project.dialogueActs.find((a) => a.id === turn.dialogueActId)
  const priorAction = priorTurn
    ? project.dialogueActs.find((a) => a.id === priorTurn.dialogueActId)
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
            <TurnBreakdown
              turn={turn}
              project={project}
              priorTurn={priorTurn}
            />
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
  topicPick: { dialogueActId: string } | null
  onPickTopic: (interestId: string) => void
  onCancelTopicPick: () => void
  compactEditLink?: boolean
  composerStorageKey?: string
}) {
  const pickAction = topicPick
    ? project.dialogueActs.find((a) => a.id === topicPick.dialogueActId)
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

function InsightSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details
      open={defaultOpen}
      className="group border-t border-border pt-3 first:border-t-0 first:pt-0 [&+details]:mt-0"
    >
      <summary className="cursor-pointer list-none outline-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2 rounded-md py-0.5 pr-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground">
          {title}
          <CaretDown
            size={14}
            weight="bold"
            aria-hidden
            className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          />
        </span>
      </summary>
      <div className="mt-2 pb-1">{children}</div>
    </details>
  )
}

function InsightEmpty({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border bg-editor-shell/30 px-3 py-6 text-center text-xs text-muted-foreground">
      {message}
    </p>
  )
}

function InsightStat({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: 'positive' | 'muted'
}) {
  return (
    <div className="rounded-lg border border-border bg-panel px-2.5 py-2">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-0.5 text-sm font-semibold tabular-nums',
          accent === 'positive' && 'text-ce-positive',
          accent === 'muted' && 'text-muted-foreground',
        )}
      >
        {value}
      </p>
    </div>
  )
}

const TIER_ROWS = [
  { key: 'very_positive' as const, label: 'Very positive', bar: 'bg-ce-positive' },
  { key: 'positive' as const, label: 'Positive', bar: 'bg-ce-positive/60' },
  { key: 'neutral' as const, label: 'Neutral', bar: 'bg-foreground/25' },
  { key: 'negative' as const, label: 'Negative', bar: 'bg-ce-negative/70' },
]

function TierDistribution({
  counts,
  total,
}: {
  counts: Record<(typeof TIER_ROWS)[number]['key'], number>
  total: number
}) {
  return (
    <div className="space-y-2">
      {TIER_ROWS.map((row) => {
        const n = counts[row.key]
        const pct = (n / total) * 100
        return (
          <div key={row.key}>
            <div className="mb-1 flex justify-between text-[10px]">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="tabular-nums font-medium text-foreground">
                {n}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-panel">
              <div
                className={cn('h-full rounded-full transition-[width]', row.bar)}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DirectedRelationshipViz({
  title,
  rel,
  properties,
}: {
  title: string
  rel: Relationship
  properties: ReturnType<typeof enabledRelationshipProperties>
}) {
  const row = rel as Record<string, number>
  return (
    <div className="min-w-0 p-2.5">
      <p className="mb-2 text-[11px] font-medium text-foreground">{title}</p>
      <div className="space-y-2">
        {properties.map((prop) => {
          const value = row[prop.id] ?? prop.defaultValue
          const min = prop.kind === 'bipolar' ? -100 : 0
          const span = 100 - min
          const pct =
            span > 0
              ? Math.min(100, Math.max(0, ((value - min) / span) * 100))
              : 0
          return (
            <div key={prop.id}>
              <div className="mb-0.5 flex justify-between gap-2 text-[10px]">
                <span className="truncate text-muted-foreground">
                  {relationshipPropertyLabel(prop)}
                </span>
                <span className="shrink-0 tabular-nums font-medium">
                  {formatNum(value, {
                    signed: prop.kind === 'bipolar',
                  })}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-panel">
                <div
                  className="h-full rounded-full bg-foreground/35"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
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
        const action = project.dialogueActs.find((a) => a.id === turn.dialogueActId)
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

  const inspect =
    turns.find((t) => t.id === highlightTurnId) ?? turns[turns.length - 1]
  const inspectAct = inspect?.planner
    ? project.dialogueActs.find((a) => a.id === inspect.planner!.dialogueActId)
    : undefined
  const relProperties = enabledRelationshipProperties(project)
  const turnTotal = Math.max(1, turns.length)

  return (
    <OverlayScrollArea className="min-h-0 flex-1" viewportClassName="p-3">
      <h3 className="mb-3 text-sm font-semibold text-foreground">
        Session insights
      </h3>

      <InsightSection title="Overview">
        <div className="grid grid-cols-2 gap-2">
          <InsightStat
            label="Status"
            value={session.status === 'active' ? 'Live' : 'Ended'}
            accent={session.status === 'active' ? 'positive' : 'muted'}
          />
          <InsightStat label="Turns" value={String(turns.length)} />
          <InsightStat
            label="Avg score"
            value={
              avgScore != null ? formatNum(avgScore, { signed: true }) : '—'
            }
          />
          <InsightStat
            label="Their lines"
            value={`${aiLines} AI · ${templateLines} tmpl`}
          />
        </div>
      </InsightSection>

      <InsightSection title="Feelings">
        <ConversationEmotionalPanel
          project={project}
          player={player}
          npc={npc}
          turns={turns}
          highlightTurnId={highlightTurnId}
          compact
          hideSectionHeader
        />
      </InsightSection>

      <InsightSection title="Outcome mix">
        <TierDistribution counts={tierCounts} total={turnTotal} />
        {topicName ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Topic:{' '}
            <span className="font-medium text-foreground">{topicName}</span>
          </p>
        ) : null}
        {sessionFlags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {sessionFlags.map((f) => (
              <span
                key={f}
                className="rounded-md border border-border bg-panel-elevated px-1.5 py-0.5 text-[10px] text-foreground"
              >
                {f}
              </span>
            ))}
          </div>
        ) : null}
      </InsightSection>

      <InsightSection title="Relationship">
        <div className="overflow-hidden rounded-lg border border-border bg-editor-shell/40">
          <div className="grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 divide-border">
            <DirectedRelationshipViz
              title={`${player.name} → ${npc.name}`}
              rel={rels.ab}
              properties={relProperties}
            />
            <DirectedRelationshipViz
              title={`${npc.name} → ${player.name}`}
              rel={rels.ba}
              properties={relProperties}
            />
          </div>
        </div>
        {relFlags(rels.ab, `${player.name} → ${npc.name} flags`)}
        {relFlags(rels.ba, `${npc.name} → ${player.name} flags`)}
      </InsightSection>

      {inspect?.planner ? (
        <InsightSection title="Planner · selected turn">
          <p className="text-xs font-medium text-foreground">
            {inspectAct?.name ?? inspect.planner.dialogueActId}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Intent {inspect.planner.intent}
            {inspect.planner.topicId
              ? ` · topic ${inspect.planner.topicId}`
              : ''}
            {inspect.planner.tone ? ` · tone ${inspect.planner.tone}` : ''}
          </p>
          <p className="mt-1 truncate text-[10px] text-muted-foreground">
            Line {inspect.dialogueLineId ?? '—'}
          </p>
        </InsightSection>
      ) : null}

      <InsightSection title="State changes">
        {changeFeed.length === 0 ? (
          <InsightEmpty message="No stat changes yet" />
        ) : (
          <ul className="space-y-2">
            {changeFeed.map((evt, i) => {
              const delta = evt.change.after - evt.change.before
              return (
                <li
                  key={`${evt.turnKey}-${evt.change.field}-${i}`}
                  className="rounded-lg border border-border bg-panel-elevated/40 px-2.5 py-2 text-[10px]"
                >
                  <p className="font-medium text-foreground">
                    Turn {evt.index} · {evt.speaker} · {evt.actionName}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    {tierLabel(evt.tier)} · score{' '}
                    {formatNum(evt.score, { signed: true })}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {resolveChangeWhoLabel(
                        evt.change.who,
                        turns[evt.index - 1]!,
                        project,
                      )}{' '}
                      · {evt.change.field}
                    </span>
                    <span
                      className={cn(
                        'tabular-nums font-medium',
                        delta > 0 && 'text-ce-positive',
                        delta < 0 && 'text-ce-negative',
                      )}
                    >
                      {formatNum(evt.change.before)} →{' '}
                      {formatNum(evt.change.after)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </InsightSection>

      <InsightSection title="Memories formed">
        {sessionMemories.length === 0 ? (
          <InsightEmpty message="No memories from this chat yet" />
        ) : (
          <ul className="space-y-2">
            {sessionMemories.map((m) => {
              const owner = project.characters.find(
                (c) => c.id === m.ownerCharacterId,
              )?.name
              return (
                <li
                  key={m.id}
                  className="rounded-lg border border-border bg-editor-shell/40 px-2.5 py-2 text-[10px]"
                >
                  <p className="font-medium text-foreground">
                    {owner ?? 'Someone'} · {m.eventType}
                  </p>
                  <p className="mt-0.5 text-foreground/90">{m.content}</p>
                </li>
              )
            })}
          </ul>
        )}
      </InsightSection>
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

function scoreComponentLabel(component: string): string {
  return (
    COMPONENT_CAP_LABELS[component as keyof typeof COMPONENT_CAP_LABELS] ??
    component.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
  )
}

function SignedScoreBar({
  label,
  amount,
  detail,
  scale,
}: {
  label: string
  amount: number
  detail?: string
  scale: number
}) {
  const center = 50
  const widthPct = scale > 0 ? (Math.abs(amount) / scale) * 50 : 0
  const tip = amount >= 0 ? center + widthPct : center - widthPct
  const left = Math.min(center, tip)
  const barWidth = Math.abs(tip - center) || (amount !== 0 ? 0.5 : 0)
  const positive = amount >= 0

  return (
    <li className="min-w-0">
      <div className="mb-0.5 flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate text-muted-foreground" title={label}>
          {label}
          {detail ? (
            <span className="font-normal text-foreground/70"> · {detail}</span>
          ) : null}
        </span>
        <span
          className={cn(
            'shrink-0 tabular-nums font-semibold',
            amount > 0 && 'text-ce-positive',
            amount < 0 && 'text-ce-negative',
          )}
        >
          {formatNum(amount, { signed: true })}
        </span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-foreground/8">
        <span
          className="absolute top-0 bottom-0 w-px bg-border"
          style={{ left: `${center}%` }}
          aria-hidden
        />
        <span
          className={cn(
            'absolute top-0 bottom-0 rounded-full',
            positive ? 'bg-ce-positive/65' : 'bg-ce-negative/55',
          )}
          style={{ left: `${left}%`, width: `${barWidth}%` }}
        />
      </div>
    </li>
  )
}

function TurnWhySection({
  turn,
  project,
  priorTurn,
  outcomeTier,
}: {
  turn: ConversationTurn
  project: Project
  priorTurn?: ConversationTurn
  outcomeTier: string
}) {
  const actor = project.characters.find((c) => c.id === turn.actorId)
  const act =
    project.dialogueActs.find((a) => a.id === turn.dialogueActId) ??
    project.dialogueActs.find((a) => a.id === turn.planner?.dialogueActId)
  const line = turn.dialogueLineId
    ? project.dialogueLines.find((l) => l.id === turn.dialogueLineId)
    : undefined
  const topicId =
    turn.planner?.topicId ?? turn.topicInterestId ?? undefined
  const topicName = topicId
    ? project.interests.find((i) => i.id === topicId)?.name ?? topicId
    : undefined
  const priorAct = priorTurn
    ? project.dialogueActs.find((a) => a.id === priorTurn.dialogueActId)
    : undefined
  const dialogueSource =
    turn.dialogue?.source ?? turn.dialogueSource ?? 'template'
  const templateText =
    turn.dialogue?.templateDialogue ??
    turn.templateDialogue ??
    line?.text ??
    ''
  const chosenRank = turn.selection?.rankedCandidates?.find(
    (r) => r.actionId === turn.dialogueActId,
  )
  const otherActs =
    turn.selection?.rankedCandidates
      ?.filter((r) => r.actionId !== turn.dialogueActId && Number.isFinite(r.score))
      .slice(0, 4) ?? []
  const candidateLines = turn.planner?.candidateLineIds ?? []

  return (
    <section className="space-y-2 rounded-md border border-border bg-editor-shell/40 p-2">
      <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Why this response
      </h4>
      <ol className="list-decimal space-y-1.5 pl-4 text-[11px] leading-snug text-muted-foreground">
        <li>
          <span className="text-muted-foreground">Planner chose </span>
          <span className="font-medium text-foreground">
            {act?.name ?? 'Unknown act'}
          </span>
          {act?.intent ? (
            <span className="text-muted-foreground"> · intent </span>
          ) : null}
          {act?.intent ? (
            <span className="font-medium text-foreground">{act.intent}</span>
          ) : null}
          {chosenRank ? (
            <span className="text-muted-foreground">
              {' '}
              (planner score{' '}
              <span className="font-medium text-foreground">
                {formatNum(chosenRank.score, { signed: true })}
              </span>
              )
            </span>
          ) : null}
        </li>
        {priorTurn && priorAct ? (
          <li>
            <span className="text-muted-foreground">In context after </span>
            <span className="font-medium text-foreground">
              {project.characters.find((c) => c.id === priorTurn.actorId)
                ?.name ?? 'they'}
            </span>
            <span className="text-muted-foreground"> · </span>
            <span className="font-medium text-foreground">{priorAct.name}</span>
          </li>
        ) : null}
        {topicName ? (
          <li>
            <span className="text-muted-foreground">Topic focus: </span>
            <span className="font-medium text-foreground">{topicName}</span>
          </li>
        ) : null}
        {turn.planner?.tone ? (
          <li>
            <span className="text-muted-foreground">Tone: </span>
            <span className="font-medium text-foreground">
              {turn.planner.tone}
            </span>
          </li>
        ) : null}
        <li>
          <span className="text-muted-foreground">Move scored </span>
          <span className="font-medium text-foreground">
            {formatNum(turn.execution?.score ?? turn.score, { signed: true })}
          </span>
          <span className="text-muted-foreground"> → </span>
          <span className="font-medium capitalize text-foreground">
            {tierLabel(outcomeTier)}
          </span>
          {turn.reaction ? (
            <>
              <span className="text-muted-foreground">
                {' '}
                · listener reaction{' '}
              </span>
              <span className="font-medium text-foreground">
                {turn.reaction.outcome.replace(/_/g, ' ')}
              </span>
              <span className="text-muted-foreground">
                , which steered line retrieval
              </span>
            </>
          ) : null}
        </li>
        <li>
          {line ? (
            <>
              <span className="text-muted-foreground">Library line matched </span>
              <span className="font-medium text-foreground">
                “{line.text.slice(0, 56)}
                {line.text.length > 56 ? '…' : ''}”
              </span>
              {candidateLines.length > 1 ? (
                <span className="text-muted-foreground">
                  {' '}
                  (best of {candidateLines.length} candidates)
                </span>
              ) : null}
            </>
          ) : (
            <span className="text-muted-foreground">
              No dialogue line id on this turn.
            </span>
          )}
        </li>
        {dialogueSource === 'llm' ? (
          <li>
            <span className="font-medium text-foreground">Gemini</span>
            <span className="text-muted-foreground">
              {' '}
              rewrote the template into the spoken line
            </span>
            {templateText && templateText !== turn.renderedDialogue ? (
              <span className="mt-1 block text-muted-foreground">
                Template was:{' '}
                <span className="font-medium text-foreground">
                  “{templateText.slice(0, 48)}
                  {templateText.length > 48 ? '…' : ''}”
                </span>
              </span>
            ) : null}
          </li>
        ) : (
          <li>
            <span className="text-muted-foreground">
              Spoken text is the rendered template
              {actor ? ` (${actor.name})` : ''}.
            </span>
          </li>
        )}
      </ol>
      {otherActs.length > 0 ? (
        <div className="border-t border-border/60 pt-2">
          <p className="mb-1 text-[10px] text-muted-foreground">
            Other acts the planner considered
          </p>
          <ul className="space-y-0.5">
            {otherActs.map((r) => {
              const alt = project.dialogueActs.find((a) => a.id === r.actionId)
              return (
                <li
                  key={r.actionId}
                  className="flex justify-between gap-2 text-[10px]"
                >
                  <span className="min-w-0 truncate font-medium text-foreground">
                    {alt?.name ?? r.actionId}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatNum(r.score, { signed: true })}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

export function TurnBreakdown({
  turn,
  project,
  priorTurn,
}: {
  turn: ConversationTurn
  project: Project
  priorTurn?: ConversationTurn
}) {
  const score = turn.execution?.score ?? turn.score
  const tier = turn.execution?.outcomeTier ?? turn.outcomeTier
  const scale = Math.max(
    1,
    ...turn.scoreBreakdown.map((b) => Math.abs(b.amount)),
  )

  return (
    <div
      className={cn(
        'mt-1 space-y-3 rounded-lg border border-border bg-panel p-2.5 text-[11px] shadow-sm',
        TURN_BREAKDOWN_PANEL_CLASS,
      )}
    >
      <TurnWhySection
        turn={turn}
        project={project}
        priorTurn={priorTurn}
        outcomeTier={tier}
      />

      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
        <div>
          <p className="text-[10px] text-muted-foreground">Turn score</p>
          <p className="text-base font-semibold tabular-nums text-foreground">
            {formatNum(score, { signed: true })}
          </p>
        </div>
        <span
          className={cn(
            'rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize',
            tier === 'very_positive' || tier === 'positive'
              ? 'border-ce-positive/40 bg-ce-positive/10 text-foreground'
              : tier === 'negative'
                ? 'border-ce-negative/40 bg-ce-negative/10 text-foreground'
                : 'border-border bg-panel-elevated text-foreground',
          )}
        >
          {tierLabel(tier)}
        </span>
      </div>

      <section className="space-y-1.5">
        <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Score ingredients
        </h4>
        {turn.scoreBreakdown.length === 0 ? (
          <p className="text-muted-foreground">No breakdown recorded.</p>
        ) : (
          <ul className="space-y-2">
            {turn.scoreBreakdown.map((b, i) => (
              <SignedScoreBar
                key={`${b.component}-${i}`}
                label={scoreComponentLabel(b.component)}
                amount={b.amount}
                detail={b.detail}
                scale={scale}
              />
            ))}
          </ul>
        )}
      </section>

      {turn.reaction ? (
        <section className="rounded-md border border-border bg-editor-shell/50 px-2 py-1.5">
          <p className="text-[10px] text-muted-foreground">Their reaction</p>
          <p className="mt-0.5 font-medium capitalize text-foreground">
            {turn.reaction.outcome.replace(/_/g, ' ')}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Disposition {formatNum(turn.reaction.disposition, { signed: true })}
          </p>
        </section>
      ) : null}

      {turn.stateChanges.length > 0 ? (
        <section className="space-y-1.5">
          <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            State updated
          </h4>
          <ul className="space-y-1">
            {turn.stateChanges.map((c, i) => {
              const delta = c.after - c.before
              return (
                <li
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-md bg-panel-elevated/50 px-2 py-1"
                >
                  <span className="min-w-0 truncate text-muted-foreground">
                    {resolveChangeWhoLabel(c.who, turn, project)} ·{' '}
                    {formatEffectFieldLabel(project, c.field)}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 tabular-nums font-medium',
                      delta > 0 && 'text-ce-positive',
                      delta < 0 && 'text-ce-negative',
                    )}
                  >
                    {formatNum(c.before)} → {formatNum(c.after)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {(turn.effectResolutions?.length ?? 0) > 0 ? (
        <section className="space-y-1.5">
          <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Applied effects
          </h4>
          <ul className="space-y-1">
            {turn.effectResolutions!.map((er, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-2 rounded-md bg-panel-elevated/50 px-2 py-1"
              >
                <span className="min-w-0 truncate text-muted-foreground">
                  {resolveChangeWhoLabel(er.who, turn, project)} ·{' '}
                  {formatEffectFieldLabel(project, er.field)}
                </span>
                <span className="shrink-0 tabular-nums font-medium">
                  Δ {formatNum(er.finalDelta, { signed: true })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {turn.selection && turn.selection.status !== 'available' ? (
        <p className="text-ce-warning">
          Selection: {turn.selection.status}
          {turn.selection.reasons?.length
            ? ` — ${turn.selection.reasons.join('; ')}`
            : ''}
        </p>
      ) : null}
    </div>
  )
}
