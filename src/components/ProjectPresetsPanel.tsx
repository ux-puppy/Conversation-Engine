import { useProjectStore } from '../store/projectStore'
import { useSimulationUiStore } from '../store/simulationUiStore'
import { Button } from './ui/Button'
import { cn } from '../lib/utils'

type PresetId = 'master' | 'master_lite' | 'starter'

const PRESETS: {
  id: PresetId
  label: string
  confirm: string
  variant?: 'ghost' | 'secondary' | 'danger'
}[] = [
  {
    id: 'master',
    label: 'Master Library',
    confirm:
      'Load Social Simulation Master Library? This replaces definitions, dialogue, interactions, and characters.',
    variant: 'ghost',
  },
  {
    id: 'master_lite',
    label: 'Master Library (Lite)',
    confirm:
      'Load Master Library (Lite)? ~20% of catalog content for easier tuning.',
    variant: 'ghost',
  },
  {
    id: 'starter',
    label: 'Starter project',
    confirm: 'Reset entire project to starter content?',
    variant: 'danger',
  },
]

function resetSimulationUi() {
  const ui = useSimulationUiStore.getState()
  ui.setDockComposingNew(false)
  ui.setOpenSessionId(null)
  ui.setExpandedTurn(null)
  ui.setTopicPick(null)
  ui.setWhyActionId(null)
}

function loadPreset(id: PresetId) {
  const preset = PRESETS.find((p) => p.id === id)
  if (!preset || !window.confirm(preset.confirm)) return
  const store = useProjectStore.getState()
  if (id === 'master') store.resetToMasterLibrary()
  else if (id === 'master_lite') store.resetToMasterLite()
  else store.resetToStarter()
  resetSimulationUi()
}

export function ProjectPresetsPanel({
  variant = 'page',
}: {
  variant?: 'sidebar' | 'page'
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
              (preset.id === 'master' && currentOrigin === 'master') ||
              (preset.id === 'master_lite' && currentOrigin === 'master_lite') ||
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

  return (
    <section className="space-y-2 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Project presets</h3>
      <p className="text-xs text-muted-foreground">
        Replace all project content with a built-in catalog. Your project name
        is kept; everything else is overwritten.
      </p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <Button
            key={preset.id}
            variant={
              preset.id === 'starter'
                ? 'danger'
                : preset.id === 'master'
                  ? 'secondary'
                  : 'secondary'
            }
            onClick={() => loadPreset(preset.id)}
          >
            {preset.id === 'master'
              ? 'Load Master Library'
              : preset.id === 'master_lite'
                ? 'Load Master Library (Lite)'
                : 'Reset to starter project'}
          </Button>
        ))}
      </div>
    </section>
  )
}