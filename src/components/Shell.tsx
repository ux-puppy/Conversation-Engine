import {
  ArrowClockwise,
  ArrowCounterClockwise,
  Books,
  Brain,
  ChatsCircle,
  ChatText,
  Cloud,
  CloudCheck,
  CloudSlash,
  CircleNotch,
  Gear,
  PlayCircle,
  Scales,
  ShareNetwork,
  UserCircle,
  WarningCircle,
  type Icon,
} from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { SimulationDock } from '../features/simulation/SimulationDock'
import { useStore } from 'zustand'
import { cn } from '../lib/utils'
import { useProjectStore } from '../store/projectStore'
import { validateProject } from '../validation/references'
import { Button } from './ui/Button'
import { ProjectPresetsPanel } from './ProjectPresetsPanel'
import { SidebarPlayData } from './SidebarPlayData'
import { ControlTooltip } from './ui/tooltip'

const nav: {
  to: string
  label: string
  Icon: Icon
}[] = [
  { to: '/characters', label: 'Characters', Icon: UserCircle },
  { to: '/libraries', label: 'Definition Libraries', Icon: Books },
  { to: '/interactions', label: 'Interactions', Icon: ChatsCircle },
  { to: '/dialogue', label: 'Dialogue Library', Icon: ChatText },
  { to: '/relationships', label: 'Relationships', Icon: ShareNetwork },
  { to: '/memory', label: 'Memory', Icon: Brain },
  { to: '/simulation', label: 'Simulation', Icon: PlayCircle },
  { to: '/balance', label: 'Balance', Icon: Scales },
  { to: '/settings', label: 'Project Settings', Icon: Gear },
]

export function Shell() {
  const location = useLocation()
  const isSettings = location.pathname === '/settings'
  const onSimulation = location.pathname === '/simulation'
  const project = useProjectStore((s) => s.project)
  const showSimulationDock = !onSimulation && Boolean(project)
  const saveStatus = useProjectStore((s) => s.saveStatus)
  const pastCount = useStore(
    useProjectStore.temporal,
    (s) => s.pastStates.length,
  )
  const futureCount = useStore(
    useProjectStore.temporal,
    (s) => s.futureStates.length,
  )

  const issues = project ? validateProject(project) : []
  const errors = issues.filter((i) => i.severity === 'error')

  return (
    <div className="flex h-screen min-h-0">
      <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-editor-shell">
        <div className="border-b border-border px-4 py-4">
          <h1 className="text-sm font-semibold leading-tight">
            Conversation Studio
          </h1>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
          {nav.map(({ to, label, Icon: NavIcon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex h-[30px] items-center gap-2 rounded-md px-2 text-sm font-medium',
                  isActive
                    ? 'bg-panel-elevated text-foreground'
                    : 'text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground',
                )
              }
            >
              <NavIcon size={16} weight="bold" className="shrink-0" aria-hidden />
              <span className="min-w-0 truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
        <ProjectPresetsPanel variant="sidebar" />
        <SidebarPlayData />
        <SidebarFooter
          saveStatus={saveStatus}
          pastCount={pastCount}
          futureCount={futureCount}
          errorCount={errors.length}
        />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1">
          <main
            className={cn(
              'flex min-h-0 min-w-0 flex-1 flex-col p-4',
              isSettings
                ? 'overflow-auto euclid-native-scroll'
                : 'overflow-hidden',
            )}
          >
            <Outlet />
          </main>
          {showSimulationDock ? <SimulationDock /> : null}
        </div>
      </div>
    </div>
  )
}

function SidebarFooter({
  saveStatus,
  pastCount,
  futureCount,
  errorCount,
}: {
  saveStatus: string
  pastCount: number
  futureCount: number
  errorCount: number
}) {
  const saveLabel =
    saveStatus === 'saved'
      ? 'Saved'
      : saveStatus === 'saving'
        ? 'Saving…'
        : saveStatus === 'error'
          ? 'Save failed'
          : 'Unsaved changes'

  return (
    <div className="mt-auto shrink-0 border-t border-border px-2 py-2">
      <div className="flex items-center justify-center gap-0.5">
        <ControlTooltip content={saveLabel} side="top" align="center">
          <SaveStatusIcon status={saveStatus} label={saveLabel} />
        </ControlTooltip>
        <ControlTooltip content="Undo" side="top" align="center">
          <Button
            type="button"
            size="iconSm"
            variant="ghost"
            disabled={pastCount === 0}
            aria-label="Undo"
            onClick={() => useProjectStore.temporal.getState().undo()}
          >
            <ArrowCounterClockwise size={16} weight="bold" />
          </Button>
        </ControlTooltip>
        <ControlTooltip content="Redo" side="top" align="center">
          <Button
            type="button"
            size="iconSm"
            variant="ghost"
            disabled={futureCount === 0}
            aria-label="Redo"
            onClick={() => useProjectStore.temporal.getState().redo()}
          >
            <ArrowClockwise size={16} weight="bold" />
          </Button>
        </ControlTooltip>
        {errorCount > 0 ? (
          <ControlTooltip
            content={`${errorCount} validation issue(s) — open Project Settings`}
            side="top"
            align="center"
          >
            <Link
              to="/settings"
              aria-label={`${errorCount} validation issues`}
              className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-ce-negative hover:bg-ce-negative/10"
            >
              <WarningCircle size={16} weight="bold" />
            </Link>
          </ControlTooltip>
        ) : null}
      </div>
    </div>
  )
}

function SaveStatusIcon({ status, label }: { status: string; label: string }) {
  const color =
    status === 'saved'
      ? 'text-ce-positive'
      : status === 'error'
        ? 'text-ce-negative'
        : 'text-ce-warning'

  const icon =
    status === 'saving' ? (
      <CircleNotch size={16} weight="bold" className="animate-spin" />
    ) : status === 'saved' ? (
      <CloudCheck size={16} weight="bold" />
    ) : status === 'error' ? (
      <CloudSlash size={16} weight="bold" />
    ) : (
      <Cloud size={16} weight="bold" />
    )

  return (
    <span
      className={cn(
        'inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg',
        color,
      )}
      role="status"
      aria-label={label}
    >
      {icon}
    </span>
  )
}