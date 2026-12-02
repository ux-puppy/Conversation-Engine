import { useMemo } from 'react'
import {
  enabledFeelingStats,
  feelingStatLabel,
  formatFeelingStrip,
} from '../../lib/emotionalFeelings'
import {
  buildSessionEmotionalTimeline,
  emotionalChangesFromTurn,
  type EmotionalTurnChange,
  type PairEmotionalSnapshot,
} from '../../lib/emotionalStateTimeline'
import { cn, formatNum } from '../../lib/utils'
import type {
  Character,
  ConversationTurn,
  EmotionalState,
  Project,
} from '../../schema/entities'

function bipolarPercent(value: number): number {
  return ((value + 100) / 200) * 100
}

function vitalPercent(value: number): number {
  return Math.max(0, Math.min(100, value))
}

function BipolarFeelingBar({
  label,
  value,
  compact,
}: {
  label: string
  value: number
  compact?: boolean
}) {
  const center = 50
  const tip = bipolarPercent(value)
  const left = Math.min(center, tip)
  const width = Math.abs(tip - center)
  const positive = value >= 0
  return (
    <div className={cn('min-w-0', compact ? 'space-y-0.5' : 'space-y-1')}>
      <div className="flex items-baseline justify-between gap-2 text-[10px]">
        <span className="truncate text-muted-foreground" title={label}>
          {label}
        </span>
        <span className="shrink-0 tabular-nums text-foreground">
          {formatNum(value, { signed: true })}
        </span>
      </div>
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-full bg-foreground/10',
          compact ? 'h-1.5' : 'h-2',
        )}
      >
        <span
          className="absolute top-0 bottom-0 w-px bg-border"
          style={{ left: `${center}%` }}
          aria-hidden
        />
        <span
          className={cn(
            'absolute top-0 bottom-0 rounded-full',
            positive ? 'bg-ce-positive/70' : 'bg-ce-negative/60',
          )}
          style={{ left: `${left}%`, width: `${width || 0.5}%` }}
        />
      </div>
    </div>
  )
}

function VitalBar({
  label,
  value,
  compact,
}: {
  label: string
  value: number
  compact?: boolean
}) {
  const w = vitalPercent(value)
  return (
    <div className={cn('min-w-0', compact ? 'space-y-0.5' : 'space-y-1')}>
      <div className="flex items-baseline justify-between gap-2 text-[10px]">
        <span className="truncate text-muted-foreground">{label}</span>
        <span className="shrink-0 tabular-nums">{formatNum(value)}</span>
      </div>
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-foreground/10',
          compact ? 'h-1.5' : 'h-2',
        )}
      >
        <span
          className="block h-full rounded-full bg-foreground/35"
          style={{ width: `${w}%` }}
        />
      </div>
    </div>
  )
}

export function EmotionalStateBars({
  state,
  title,
  project,
  compact,
}: {
  state: EmotionalState
  title: string
  project: Project
  compact?: boolean
}) {
  const emo = state as Record<string, number>
  return (
    <div className="min-w-0 space-y-2">
      <p className="truncate text-xs font-medium">{title}</p>
      <p className="text-[10px] text-muted-foreground">
        {formatFeelingStrip(state)}
      </p>
      <div className={cn('space-y-2', compact && 'space-y-1.5')}>
        {enabledFeelingStats(project).map((stat) =>
          stat.kind === 'bipolar' ? (
            <BipolarFeelingBar
              key={stat.id}
              label={feelingStatLabel(stat)}
              value={emo[stat.id] ?? 0}
              compact={compact}
            />
          ) : (
            <VitalBar
              key={stat.id}
              label={feelingStatLabel(stat)}
              value={emo[stat.id] ?? 0}
              compact={compact}
            />
          ),
        )}
      </div>
    </div>
  )
}

function shortField(field: EmotionalTurnChange['field']): string {
  switch (field) {
    case 'mood':
      return 'mood'
    case 'happiness':
      return 'happy'
    case 'flirtiness':
      return 'flirt'
    case 'anger':
      return 'anger'
    case 'anxiety':
      return 'anx'
    case 'playfulness':
      return 'play'
    case 'energy':
      return 'energy'
    case 'socialBattery':
      return 'social'
    default:
      return field
  }
}

export function TurnEmotionalDeltaRow({
  changes,
  className,
}: {
  changes: EmotionalTurnChange[]
  className?: string
}) {
  if (changes.length === 0) return null
  return (
    <div className={cn('flex w-full flex-wrap gap-1', className)}>
      {changes.map((c, i) => (
        <span
          key={`${c.participantId}-${c.field}-${i}`}
          className={cn(
            'inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] leading-snug',
            c.delta > 0
              ? 'border-ce-positive/30 bg-ce-positive/10 text-foreground'
              : c.delta < 0
                ? 'border-ce-negative/30 bg-ce-negative/10 text-foreground'
                : 'border-border bg-panel-elevated/60',
          )}
          title={`${c.participantName} · ${c.fieldLabel}: ${c.before} → ${c.after}`}
        >
          <span className="font-medium">{c.participantName}</span>
          <span className="text-muted-foreground">{shortField(c.field)}</span>
          <span className="tabular-nums font-medium">
            {formatNum(c.delta, { signed: true })}
          </span>
        </span>
      ))}
    </div>
  )
}

function PanelHeader({
  subtitle,
  compact,
}: {
  subtitle: string
  compact?: boolean
}) {
  return (
    <div>
      <h4
        className={cn(
          'font-medium uppercase tracking-wide text-muted-foreground',
          compact ? 'text-[10px]' : 'text-[11px]',
        )}
      >
        Emotional state
      </h4>
      <p className="text-[10px] text-muted-foreground">{subtitle}</p>
    </div>
  )
}

function SnapshotAfterTurn({
  snapshot,
  playerName,
  npcName,
}: {
  snapshot: PairEmotionalSnapshot | undefined
  playerName: string
  npcName: string
}) {
  if (!snapshot) return null
  return (
    <div className="mt-2 grid gap-2 border-t border-border/60 pt-2 sm:grid-cols-2">
      <MiniMoodSummary name={playerName} state={snapshot.player} />
      <MiniMoodSummary name={npcName} state={snapshot.npc} />
    </div>
  )
}

function MiniMoodSummary({
  name,
  state,
}: {
  name: string
  state: EmotionalState
}) {
  const emo = state as Record<string, number>
  const top = Object.keys(emo)
    .filter((k) => k !== 'energy' && k !== 'socialBattery')
    .filter((k) => Math.abs(emo[k] ?? 0) >= 12)
    .slice(0, 3)
    .map(
      (k) =>
        `${k} ${formatNum(emo[k], { signed: true })}`,
    )
  return (
    <p className="text-[10px] text-muted-foreground">
      <span className="font-medium text-foreground">{name}</span>
      {top.length ? `: ${top.join(', ')}` : ': —'}
    </p>
  )
}

function EmotionalTurnTimeline({
  project,
  turns,
  timeline,
  player,
  npc,
  highlightTurnId,
  compact,
}: {
  project: Project
  turns: ConversationTurn[]
  timeline: PairEmotionalSnapshot[]
  player: Character
  npc: Character
  highlightTurnId: string | null
  compact?: boolean
}) {
  const items = turns
    .map((turn, index) => {
      const changes = emotionalChangesFromTurn(turn, project)
      if (changes.length === 0) return null
      const speaker = project.characters.find((c) => c.id === turn.actorId)
      const actId = turn.dialogueActId ?? turn.actionId
      const action = project.dialogueActs.find((a) => a.id === actId)
      const active =
        highlightTurnId === turn.id ||
        (!highlightTurnId && index === turns.length - 1)
      return (
        <li
          key={turn.id}
          className={cn(
            'rounded-lg border px-2 py-1.5',
            active
              ? 'border-foreground/25 bg-panel-elevated/80'
              : 'border-border/60 bg-panel/40',
          )}
        >
          <p className="text-[10px] text-muted-foreground">
            #{index + 1}{' '}
            <span className="text-foreground">
              {speaker?.name ?? '?'} · {action?.name ?? 'move'}
            </span>
          </p>
          <TurnEmotionalDeltaRow changes={changes} className="mt-1" />
          {!compact && active ? (
            <SnapshotAfterTurn
              snapshot={timeline[index + 1]}
              playerName={player.name}
              npcName={npc.name}
            />
          ) : null}
        </li>
      )
    })
    .filter(Boolean)

  if (items.length === 0) {
    return (
      <p className="text-[10px] text-muted-foreground">
        No feeling changes recorded yet.
      </p>
    )
  }

  return (
    <section className="space-y-2 border-t border-border pt-3">
      <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Change per message
      </h4>
      <ul
        className={cn(
          'space-y-2',
          compact && 'max-h-36 space-y-1.5 overflow-y-auto pr-1',
        )}
      >
        {items}
      </ul>
    </section>
  )
}

export function ConversationEmotionalPanel({
  project,
  player,
  npc,
  turns,
  highlightTurnId,
  compact,
  hideSectionHeader,
}: {
  project: Project
  player: Character
  npc: Character
  turns: ConversationTurn[]
  highlightTurnId?: string | null
  compact?: boolean
  /** Parent already renders a section title (e.g. insights sidebar). */
  hideSectionHeader?: boolean
}) {
  const timeline = useMemo(
    () => buildSessionEmotionalTimeline(player, npc, turns),
    [player, npc, turns],
  )

  const viewSnapshot = useMemo(() => {
    if (highlightTurnId) {
      return timeline.find((s) => s.turnId === highlightTurnId)
    }
    return timeline[timeline.length - 1]
  }, [timeline, highlightTurnId])

  const playerState = viewSnapshot?.player ?? player.emotionalState
  const npcState = viewSnapshot?.npc ?? npc.emotionalState

  const subtitle = highlightTurnId
    ? 'After selected message'
    : turns.length > 0
      ? 'After latest message'
      : 'Before chat (character sheet)'

  return (
    <div className={cn('space-y-3', compact && 'space-y-2')}>
      {hideSectionHeader ? null : (
        <PanelHeader subtitle={subtitle} compact={compact} />
      )}
      <div
        className={cn(
          'grid gap-3',
          compact ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-2',
        )}
      >
        <EmotionalStateBars
          state={playerState}
          title={player.name}
          project={project}
          compact={compact}
        />
        <EmotionalStateBars
          state={npcState}
          title={npc.name}
          project={project}
          compact={compact}
        />
      </div>
      <EmotionalTurnTimeline
        project={project}
        turns={turns}
        timeline={timeline}
        player={player}
        npc={npc}
        highlightTurnId={highlightTurnId ?? null}
        compact={compact}
      />
    </div>
  )
}