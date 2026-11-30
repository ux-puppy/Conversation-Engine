import {
  ArrowsOut,
  CaretLeft,
  CaretRight,
  ChatCircle,
  PhoneDisconnect,
  Plus,
  X,
} from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { SwitchRow } from '../../components/ui/switch-row'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { useHorizontalResize } from '../../hooks/useHorizontalResize'
import { cn } from '../../lib/utils'
import type { ConversationSession, Project } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { patchLlmRepliesEnabled } from '../../persistence/llmEnabledPreference'
import { useSimulationUiStore } from '../../store/simulationUiStore'
import { SimulationChatColumn } from './SimulationChatColumn'
import { SimulationDockNewChat } from './SimulationDockNewChat'
import { useSimulationConversation } from './useSimulationConversation'

const DOCK_WIDTH_KEY = 'ce.simulation.dockWidthPx'
const COLLAPSED_WIDTH_PX = 44

export function SimulationDock() {
  const project = useProjectStore((s) => s.project)
  const dockCollapsed = useSimulationUiStore((s) => s.dockCollapsed)
  const dockComposingNew = useSimulationUiStore((s) => s.dockComposingNew)
  const setDockComposingNew = useSimulationUiStore((s) => s.setDockComposingNew)
  const setDockCollapsed = useSimulationUiStore((s) => s.setDockCollapsed)
  const toggleDockCollapsed = useSimulationUiStore((s) => s.toggleDockCollapsed)
  const conv = useSimulationConversation()

  const maxWidth = Math.min(
    720,
    Math.round(typeof window !== 'undefined' ? window.innerWidth * 0.55 : 520),
  )
  const { widthPx, onResizePointerDown } = useHorizontalResize({
    storageKey: DOCK_WIDTH_KEY,
    defaultPx: 380,
    minPx: 280,
    maxPx: maxWidth,
  })

  if (!project) return null

  const panelWidth = dockCollapsed ? COLLAPSED_WIDTH_PX : widthPx
  const showNewChat = !conv.session || dockComposingNew

  function beginNewConversation() {
    if (conv.isLive) conv.endSession()
    setDockComposingNew(true)
    setDockCollapsed(false)
    conv.setExpandedTurn(null)
    conv.setTopicPick(null)
    conv.setWhyActionId(null)
  }

  function expandDock() {
    setDockCollapsed(false)
  }

  return (
    <aside
      className="relative flex shrink-0 flex-col border-l border-border bg-editor-shell"
      style={{ width: panelWidth }}
      aria-label="Simulation chat dock"
    >
      {!dockCollapsed ? (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize chat panel"
          className="absolute left-0 top-0 z-10 flex h-full w-2 -translate-x-1/2 cursor-ew-resize items-center justify-center hover:bg-panel-elevated/50"
          onMouseDown={(e) => {
            e.preventDefault()
            onResizePointerDown(e.clientX)
          }}
        >
          <span className="h-10 w-0.5 rounded-full bg-border" aria-hidden />
        </div>
      ) : null}

      <DockChrome
        collapsed={dockCollapsed}
        composingNew={dockComposingNew}
        project={project}
        currentSessionId={conv.session?.id ?? null}
        isLive={conv.isLive}
        aiRepliesEnabled={project.settings.llm.enabled}
        onAiRepliesEnabledChange={(enabled) =>
          patchLlmRepliesEnabled(conv.patchProject, enabled)
        }
        hasSession={Boolean(conv.session)}
        onToggleCollapsed={toggleDockCollapsed}
        onExpand={expandDock}
        onBeginNew={beginNewConversation}
        onEnd={() => conv.endSession()}
        onDismissSession={() => {
          if (dockComposingNew) conv.leaveChat()
          else if (conv.session) {
            conv.leaveChat()
          }
        }}
        onSwitchSession={(id) => {
          setDockComposingNew(false)
          conv.setOpenSessionId(id)
          conv.setExpandedTurn(null)
          setDockCollapsed(false)
        }}
      />

      {dockCollapsed ? (
        <DockCollapsedRail
          composingNew={dockComposingNew}
          isLive={conv.isLive}
          hasSession={Boolean(conv.session)}
          sessionTitle={
            conv.session
              ? `${conv.player?.name ?? '?'} · ${conv.npc?.name ?? '?'}`
              : 'Start chat'
          }
          onExpand={expandDock}
          onBeginNew={beginNewConversation}
        />
      ) : showNewChat ? (
        <SimulationDockNewChat className="min-h-0 flex-1" />
      ) : conv.session ? (
        <SimulationChatColumn
          conv={conv}
          dock
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        />
      ) : null}
    </aside>
  )
}

function sessionPairLabel(session: ConversationSession, project: Project) {
  const initiator = project.characters.find((c) => c.id === session.initiatorId)
  const otherId = session.participantIds.find((id) => id !== session.initiatorId)
  const other = project.characters.find((c) => c.id === otherId)
  const base = `${initiator?.name ?? '?'} with ${other?.name ?? '?'}`
  return session.status === 'active' ? base : `${base} (ended)`
}

function DockCollapsedRail({
  composingNew,
  isLive,
  hasSession,
  sessionTitle,
  onExpand,
  onBeginNew,
}: {
  composingNew: boolean
  isLive: boolean
  hasSession: boolean
  sessionTitle: string
  onExpand: () => void
  onBeginNew: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-2 py-2">
      <Button
        type="button"
        size="iconSm"
        variant="ghost"
        title="New conversation"
        aria-label="New conversation"
        onClick={onBeginNew}
      >
        <Plus size={16} weight="bold" />
      </Button>
      {hasSession ? (
        <button
          type="button"
          className="flex flex-col items-center gap-1.5 py-1"
          title={sessionTitle}
          onClick={onExpand}
        >
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              isLive ? 'bg-ce-positive' : 'bg-muted-foreground/50',
            )}
          />
          <ChatCircle size={18} className="text-muted-foreground" />
        </button>
      ) : (
        <button
          type="button"
          className="py-1"
          title="Expand chat"
          aria-label="Expand chat"
          onClick={onExpand}
        >
          <ChatCircle size={18} className="text-muted-foreground" />
        </button>
      )}
      <span
        className="max-h-[40vh] text-[10px] font-medium text-muted-foreground [writing-mode:vertical-rl]"
        title={sessionTitle}
      >
        {composingNew ? 'New' : hasSession ? 'Chat' : 'Sim'}
      </span>
    </div>
  )
}

function DockChrome({
  collapsed,
  composingNew,
  project,
  currentSessionId,
  isLive,
  hasSession,
  aiRepliesEnabled,
  onAiRepliesEnabledChange,
  onToggleCollapsed,
  onExpand,
  onBeginNew,
  onEnd,
  onDismissSession,
  onSwitchSession,
}: {
  collapsed: boolean
  composingNew: boolean
  project: Project
  currentSessionId: string | null
  isLive: boolean
  hasSession: boolean
  aiRepliesEnabled: boolean
  onAiRepliesEnabledChange: (enabled: boolean) => void
  onToggleCollapsed: () => void
  onExpand: () => void
  onBeginNew: () => void
  onEnd: () => void
  onDismissSession: () => void
  onSwitchSession: (sessionId: string) => void
}) {
  const navigate = useNavigate()

  const conversationOptions = useMemo(() => {
    const sorted = [...project.sessions].sort((a, b) =>
      b.startedAt.localeCompare(a.startedAt),
    )
    const active = sorted.filter((s) => s.status === 'active')
    const ended = sorted.filter((s) => s.status === 'ended').slice(0, 10)
    return [...active, ...ended]
  }, [project.sessions])

  return (
    <div
      className={cn(
        'flex shrink-0 border-b border-border bg-panel px-2 py-2',
        collapsed
          ? 'flex-col items-center py-3'
          : 'flex w-full min-w-0 items-center gap-1',
      )}
    >
      <Button
        type="button"
        size="iconSm"
        variant="ghost"
        onClick={collapsed ? onExpand : onToggleCollapsed}
        title={collapsed ? 'Expand chat panel' : 'Collapse chat panel'}
        aria-expanded={!collapsed}
      >
        {collapsed ? (
          <CaretLeft size={16} weight="bold" />
        ) : (
          <CaretRight size={16} weight="bold" />
        )}
      </Button>

      {!collapsed ? (
        <>
          {composingNew ? (
            <span className="min-w-0 flex-1 truncate px-1 text-xs font-medium">
              New conversation
            </span>
          ) : (
            <Select
              value={currentSessionId ?? undefined}
              onValueChange={onSwitchSession}
            >
              <SelectTrigger className="h-7 min-w-0 flex-1 px-2 text-xs">
                <SelectValue
                  placeholder={
                    conversationOptions.length
                      ? 'Open conversation…'
                      : 'No chats yet'
                  }
                />
              </SelectTrigger>
              <SelectContent align="end" className="max-h-64">
                {conversationOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-xs">
                    {sessionPairLabel(s, project)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            type="button"
            size="iconSm"
            variant={composingNew ? 'control' : 'ghost'}
            title="New conversation"
            aria-label="New conversation"
            onClick={onBeginNew}
          >
            <Plus size={16} weight="bold" />
          </Button>

          {hasSession && isLive && !composingNew ? (
            <SwitchRow
              compact
              className="h-7 min-w-0 max-w-[9rem] shrink px-1.5 text-xs [&_span]:text-[11px]"
              label="AI"
              tooltip="When on, their lines are rewritten by Gemini after each move. Same setting as Project Settings → AI dialogue."
              checked={aiRepliesEnabled}
              onCheckedChange={onAiRepliesEnabledChange}
            />
          ) : null}

          <Button
            type="button"
            size="iconSm"
            variant="ghost"
            title="Open full simulation"
            aria-label="Open full simulation"
            onClick={() => navigate('/simulation')}
          >
            <ArrowsOut size={16} weight="bold" />
          </Button>

          {composingNew && hasSession ? (
            <Button
              type="button"
              size="iconSm"
              variant="ghost"
              title="Back to conversation"
              aria-label="Back to conversation"
              onClick={onDismissSession}
            >
              <X size={16} weight="bold" />
            </Button>
          ) : composingNew ? null : isLive ? (
            <Button
              type="button"
              size="iconSm"
              variant="ghost"
              className="text-ce-negative hover:bg-ce-negative/10 hover:text-ce-negative"
              title="End conversation"
              aria-label="End conversation"
              onClick={onEnd}
            >
              <PhoneDisconnect size={16} weight="bold" />
            </Button>
          ) : hasSession ? (
            <Button
              type="button"
              size="iconSm"
              variant="ghost"
              title="Clear open chat"
              aria-label="Clear open chat"
              onClick={onDismissSession}
            >
              <X size={16} weight="bold" />
            </Button>
          ) : null}
        </>
      ) : null}
    </div>
  )
}