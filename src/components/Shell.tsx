import {
  Books,
  Brain,
  ChatsCircle,
  ChatText,
  Flag,
  Gear,
  PlayCircle,
  Scales,
  ShareNetwork,
  TreeStructure,
  UserCircle,
  type Icon,
} from '@phosphor-icons/react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useStore } from 'zustand'
import { cn } from '../lib/utils'
import { useProjectStore } from '../store/projectStore'
import { validateProject } from '../validation/references'
import { Button } from './ui/Button'

const nav: {
  to: string
  label: string
  Icon: Icon
}[] = [
  { to: '/characters', label: 'Characters', Icon: UserCircle },
  { to: '/libraries', label: 'Definition Libraries', Icon: Books },
  { to: '/interactions', label: 'Interactions', Icon: ChatsCircle },
  { to: '/rules', label: 'Conversation Rules', Icon: Scales },
  { to: '/dialogue', label: 'Dialogue Library', Icon: ChatText },
  { to: '/narrative-flags', label: 'Narrative flags', Icon: Flag },
  { to: '/branching', label: 'Logic tree', Icon: TreeStructure },
  { to: '/relationships', label: 'Relationships', Icon: ShareNetwork },
  { to: '/memory', label: 'Memory', Icon: Brain },
  { to: '/simulation', label: 'Simulation', Icon: PlayCircle },
  { to: '/balance', label: 'Balance', Icon: Scales },
  { to: '/settings', label: 'Project Settings', Icon: Gear },
]

export function Shell() {
  const location = useLocation()
  const isSettings = location.pathname === '/settings'
  const project = useProjectStore((s) => s.project)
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
        <nav className="flex flex-1 flex-col gap-0.5 p-2">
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
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-2 text-xs">
          <SaveIndicator status={saveStatus} />
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="ghost"
              disabled={pastCount === 0}
              onClick={() => useProjectStore.temporal.getState().undo()}
            >
              Undo
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={futureCount === 0}
              onClick={() => useProjectStore.temporal.getState().redo()}
            >
              Redo
            </Button>
          </div>
          {errors.length > 0 && (
            <span className="ml-auto text-ce-negative">
              {errors.length} validation issue(s) — check Settings or libraries
            </span>
          )}
        </header>
        <main
          className={cn(
            'flex min-h-0 flex-1 flex-col p-4',
            isSettings
              ? 'overflow-auto euclid-native-scroll'
              : 'overflow-hidden',
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SaveIndicator({ status }: { status: string }) {
  const label =
    status === 'saved'
      ? 'Saved'
      : status === 'saving'
        ? 'Saving…'
        : status === 'error'
          ? 'Save failed'
          : 'Unsaved changes'
  const color =
    status === 'saved'
      ? 'text-ce-positive'
      : status === 'error'
        ? 'text-ce-negative'
        : 'text-ce-warning'
  return <span className={color}>{label}</span>
}