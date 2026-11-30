import type { RefObject } from 'react'
import { patchLlmRepliesEnabled } from '../../persistence/llmEnabledPreference'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import {
  ChatBubble,
  ChatComposer,
  ChatHeader,
  EligibilityModal,
} from './simulationChatParts'
import type { useSimulationConversation } from './useSimulationConversation'

type ConversationApi = ReturnType<typeof useSimulationConversation>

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
    patchProject,
    navigate,
    session,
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
    expandedTurn,
    setExpandedTurn,
    whyActionId,
    setWhyActionId,
    topicPick,
    setTopicPick,
    generatingTurnId,
    scrollAnchorRef,
    runRegenerateNpcLine,
    requestAction,
    runAction,
  } = conv

  if (!project || !session) return null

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
          aiRepliesEnabled={project.settings.llm.enabled}
          onAiRepliesEnabledChange={(enabled) =>
            patchLlmRepliesEnabled(patchProject, enabled)
          }
          playerEmotional={player?.emotionalState}
          npcEmotional={npc?.emotionalState}
        />
      ) : null}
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
                    ? () => runRegenerateNpcLine(t.id, turns[i - 1]!.id)
                    : undefined
                }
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
        <ChatComposer
          speakerName={player?.name ?? 'You'}
          replyContext={replyContext}
          replyActions={replyActions}
          actionsByCategory={actionsByCategory}
          eligibilityMap={eligibilityMap}
          availabilityMap={availabilityMap}
          eligibleCount={eligibleCount}
          actionsLocked={generatingTurnId !== null}
          llmStatusNote={
            project.settings.llm.enabled
              ? llmUnavailableReason ??
                'Their replies are AI-rewritten after each move (look for the AI tag).'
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
          compactEditLink={dock}
          composerStorageKey={
            dock ? 'ce.simulation.dockComposerHeightPx' : undefined
          }
        />
      ) : (
        <div className="border-t border-border px-3 py-2 text-center text-xs text-muted-foreground">
          Conversation ended. Open Simulation for a new chat with this pair.
        </div>
      )}

      {whyActionId && (
        <EligibilityModal
          actionId={whyActionId}
          eligibilityMap={eligibilityMap}
          onClose={() => setWhyActionId(null)}
        />
      )}
    </div>
  )
}

function ScrollAnchor({ ref }: { ref: RefObject<HTMLDivElement | null> }) {
  return <div ref={ref} className="h-px" aria-hidden />
}