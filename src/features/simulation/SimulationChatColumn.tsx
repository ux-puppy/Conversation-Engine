import { useMemo } from 'react'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { Button } from '../../components/ui/Button'
import { SwitchRow } from '../../components/ui/switch-row'
import { ToggleChipGroup } from '../../components/ui/toggle-chip-group'
import { ChatBubble, ChatHeader } from './simulationChatParts'
import type { useSimulationConversation } from './useSimulationConversation'
import { useSimulationUiStore } from '../../store/simulationUiStore'

type ConversationApi = ReturnType<typeof useSimulationConversation>

function ScrollAnchor({ ref }: { ref: React.RefObject<HTMLDivElement | null> }) {
  return <div ref={ref} className="h-px shrink-0" aria-hidden />
}

export function SimulationChatColumn({
  conv,
  className,
  dock = false,
}: {
  conv: ConversationApi
  className?: string
  dock?: boolean
}) {
  const {
    project,
    session,
    turns,
    player,
    npc,
    isLive,
    expandedTurn,
    setExpandedTurn,
    scrollAnchorRef,
    nextSpeakerId,
    stepTurn,
    stepExchange,
    debugForceActId,
    setDebugForceActId,
  } = conv

  const autoPlay = useSimulationUiStore((s) => s.autoPlay)
  const setAutoPlay = useSimulationUiStore((s) => s.setAutoPlay)

  const manualActOptions = useMemo(() => {
    const acts = [...(project?.dialogueActs ?? [])].filter((a) => a.enabled)
    const byIntent = new Map<string, number>()
    for (const a of acts) {
      byIntent.set(a.intent, (byIntent.get(a.intent) ?? 0) + 1)
    }
    return acts
      .sort((a, b) => a.sortOrder - b.sortOrder || a.intent.localeCompare(b.intent))
      .map((a) => ({
        value: a.id,
        label:
          (byIntent.get(a.intent) ?? 0) > 1
            ? `${a.intent} · ${a.name}`
            : a.intent,
      }))
  }, [project?.dialogueActs])

  if (!project || !session) return null

  const nextName =
    nextSpeakerId === player?.id
      ? player?.name ?? 'You'
      : npc?.name ?? 'Them'

  return (
    <div className={className}>
      {!dock ? (
        <ChatHeader
          youName={player?.name ?? 'You'}
          themName={npc?.name ?? '…'}
          isLive={isLive}
          turnCount={turns.length}
          session={session}
          project={project}
          aiRepliesEnabled={false}
          onAiRepliesEnabledChange={() => {}}
        />
      ) : null}
      <OverlayScrollArea
        className="min-h-0 flex-1"
        viewportClassName="px-3 py-4"
      >
        {turns.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            {isLive
              ? 'Step to start — the planner picks what each character says.'
              : 'This conversation has no messages.'}
          </p>
        ) : (
          <div className="flex w-full min-w-0 flex-col gap-4">
            {turns.map((t, i) => (
              <ChatBubble
                key={t.id}
                turn={t}
                project={project}
                session={session}
                initiatorId={session.initiatorId}
                priorTurn={i > 0 ? turns[i - 1] : undefined}
                expanded={expandedTurn === t.id}
                isGenerating={false}
                onToggleInspect={() =>
                  setExpandedTurn(expandedTurn === t.id ? null : t.id)
                }
              />
            ))}
          </div>
        )}
        <ScrollAnchor ref={scrollAnchorRef} />
      </OverlayScrollArea>

      {isLive ? (
        <div className="shrink-0 border-t border-border bg-panel p-3">
          <p className="mb-2 text-xs text-muted-foreground">
            Next speaker: <strong className="text-foreground">{nextName}</strong>
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => stepTurn()}>
              Step turn
            </Button>
            <Button size="sm" variant="secondary" onClick={() => stepExchange()}>
              Step exchange
            </Button>
            <SwitchRow
              label="Auto-play"
              checked={autoPlay}
              onCheckedChange={setAutoPlay}
            />
          </div>
          <details
            open
            className="rounded-md border border-border bg-editor-shell p-2 text-xs"
          >
            <summary className="cursor-pointer font-medium text-foreground">
              Manual Action
            </summary>
            <div className="mt-2 space-y-2">
              <p className="text-[11px] text-muted-foreground">
                Choose one dialogue act for <strong className="text-foreground">your</strong>{' '}
                next turn only. Tap again to clear and let the planner decide.
              </p>
              <ToggleChipGroup
                options={manualActOptions}
                value={debugForceActId ?? undefined}
                onChange={(id) =>
                  setDebugForceActId(typeof id === 'string' ? id : null)
                }
              />
            </div>
          </details>
        </div>
      ) : null}
    </div>
  )
}