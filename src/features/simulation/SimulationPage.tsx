import { Button } from '../../components/ui/Button'
import { useProjectStore } from '../../store/projectStore'
import { SimulationChatColumn } from './SimulationChatColumn'
import { SimulationNewChatPanel } from './simulationNewChat'
import { PastSessionRow, SessionInsightsPanel } from './simulationChatParts'
import { useSimulationConversation } from './useSimulationConversation'

export function SimulationPage() {
  const project = useProjectStore((s) => s.project)
  const conv = useSimulationConversation()

  const {
    session,
    setOpenSessionId,
    setExpandedTurn,
    endSession,
    leaveChat,
    player,
    npc,
    rels,
    turns,
    expandedTurn,
  } = conv

  if (!project) return null

  const pastSessions = [...project.sessions].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  )

  const isLive = session?.status === 'active'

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
            <div className="rounded-lg border border-border bg-panel p-4">
              <SimulationNewChatPanel />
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
                        setOpenSessionId(s.id)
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
              Choose who you are, then start with you or them speaking first.
              Empty picks become random active characters. Each of your moves gets
              an automatic reply unless they opened the chat.
            </p>
          </aside>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-3">
          <SimulationChatColumn
            conv={conv}
            className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-panel lg:col-span-2"
          />

          <aside className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-panel">
            {player && npc && rels ? (
              <SessionInsightsPanel
                project={project}
                session={session}
                turns={turns}
                player={player}
                npc={npc}
                rels={rels}
                highlightTurnId={expandedTurn}
              />
            ) : null}
          </aside>
        </div>
      )}
    </div>
  )
}