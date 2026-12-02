import { useProjectStore } from '../store/projectStore'
import { useSimulationUiStore } from '../store/simulationUiStore'
import { Button } from './ui/Button'
import { cn } from '../lib/utils'

type PresetId = 'library_v3' | 'starter'

const PRESETS: {
  id: PresetId
  label: string
  confirm: string
  variant?: 'ghost' | 'secondary' | 'danger'
}[] = [
  {
    id: 'library_v3',
    label: 'Library for V3',
    confirm:
      'Load Library for V3? This replaces definitions, dialogue acts, dialogue lines, and characters with the full arts-center sandbox.',
    variant: 'secondary',
  },
  {
    id: 'starter',
    label: 'Starter project',
    confirm: 'Reset entire project to the smaller starter demo?',
    variant: 'danger',
  },
]

function resetSimulationUi() {
  const ui = useSimulationUiStore.getState()
  ui.setDockComposingNew(false)
  ui.setOpenSessionId(null)
  ui.setExpandedTurn(null)
  ui.setDebugForceActId(null)
}

function loadPreset(id: PresetId) {
  const preset = PRESETS.find((p) => p.id === id)
  if (!preset || !window.confirm(preset.confirm)) return
  const store = useProjectStore.getState()
  if (id === 'library_v3') store.resetToLibraryV3()
  else store.resetToStarter()
  resetSimulationUi()
}

export function ProjectPresetsPanel({
  variant = 'page',
}: {
  variant?: 'sidebar' | 'page' | 'embedded'
}) {
  const project = useProjectStore((s) => s.project)
  const currentOrigin = project?.origin

  if (variant === 'sidebar') {
    return (
      <section className="shrink-0 border-t border-border px-2 py-2">
        <h2 className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Project presets
        </h2>
        <ul className="space-y-0.5">
          {PRESETS.map((preset) => {
            const active =
              (preset.id === 'library_v3' &&
                currentOrigin === 'library_v3') ||
              (preset.id === 'starter' && currentOrigin === 'starter')
            return (
              <li key={preset.id}>
                <Button
                  type="button"
                  variant={preset.variant ?? 'ghost'}
                  size="sm"
                  className={cn(
                    'h-7 w-full justify-start px-2 text-xs font-normal',
                    preset.id === 'starter' &&
                      'text-ce-negative hover:bg-ce-negative/10 hover:text-ce-negative',
                    active && 'bg-panel-elevated text-foreground',
                  )}
                  onClick={() => loadPreset(preset.id)}
                >
                  <span className="min-w-0 truncate">{preset.label}</span>
                  {active ? (
                    <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                      loaded
                    </span>
                  ) : null}
                </Button>
              </li>
            )
          })}
        </ul>
      </section>
    )
  }

  if (variant === 'embedded') {
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Replace definitions, dialogue, and characters with a built-in library.
          Your project id is kept; content is overwritten.
        </p>
        <PresetButtons currentOrigin={currentOrigin} layout="list" />
      </div>
    )
  }

  return (
    <section className="space-y-2 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Project presets</h3>
      <p className="text-xs text-muted-foreground">
        Replace all project content with a built-in library. Your project id is
        kept; definitions and dialogue are overwritten.
      </p>
      <PresetButtons currentOrigin={currentOrigin} layout="row" />
    </section>
  )
}

function PresetButtons({
  currentOrigin,
  layout,
}: {
  currentOrigin: string | undefined
  layout: 'row' | 'list'
}) {
  if (layout === 'list') {
    return (
      <ul className="space-y-2">
        {PRESETS.map((preset) => {
          const active =
            (preset.id === 'library_v3' && currentOrigin === 'library_v3') ||
            (preset.id === 'starter' && currentOrigin === 'starter')
          return (
            <li
              key={preset.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-editor-shell px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{preset.label}</p>
                {active ? (
                  <p className="text-[11px] text-muted-foreground">Currently loaded</p>
                ) : null}
              </div>
              <Button
                type="button"
                variant={preset.id === 'starter' ? 'danger' : 'secondary'}
                size="sm"
                onClick={() => loadPreset(preset.id)}
              >
                Load
              </Button>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {PRESETS.map((preset) => (
        <Button
          key={preset.id}
          variant={preset.id === 'starter' ? 'danger' : 'secondary'}
          onClick={() => loadPreset(preset.id)}
        >
          {preset.id === 'library_v3'
            ? 'Load Library for V3'
            : 'Reset to starter project'}
        </Button>
      ))}
    </div>
  )
}