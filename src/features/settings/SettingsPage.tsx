import {
  Cloud,
  CloudCheck,
  CloudSlash,
  CircleNotch,
  WarningCircle,
} from '@phosphor-icons/react'
import { useRef, useState, type ReactNode } from 'react'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { ProjectPresetsPanel } from '../../components/ProjectPresetsPanel'
import { Button } from '../../components/ui/Button'
import { Input, Label } from '../../components/ui/Input'
import { NumberInput } from '../../components/ui/number-input'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { SliderControl } from '../../components/ui/slider-control'
import { SwitchRow } from '../../components/ui/switch-row'
import { TextareaField } from '../../components/ui/textarea-field'
import {
  getGeminiApiKey,
  getGeminiApiKeySource,
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
  testGeminiConnection,
} from '../../llm/generateNpcLine'
import { cn } from '../../lib/utils'
import { exportProjectJson, parseImportedJson } from '../../persistence/importExport'
import { patchLlmRepliesEnabled } from '../../persistence/llmEnabledPreference'
import type { Project } from '../../schema/entities'
import {
  validateProject,
  type ReferenceIssue,
} from '../../validation/references'
import { useProjectStore } from '../../store/projectStore'
import {
  COMPONENT_CAP_LABELS,
  SETTINGS_SECTIONS,
  TIER_THRESHOLD_LABELS,
  type SettingsSectionId,
} from './settingsLabels'

export function SettingsPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const setProject = useProjectStore((s) => s.setProject)
  const persist = useProjectStore((s) => s.persist)
  const saveStatus = useProjectStore((s) => s.saveStatus)
  const fileRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [llmTestStatus, setLlmTestStatus] = useState<string | null>(null)
  const [llmTesting, setLlmTesting] = useState(false)
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('general')
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState(
    () => getStoredGeminiApiKey() ?? '',
  )
  const geminiKeySource = getGeminiApiKeySource()

  if (!project) return null

  const issues = validateProject(project)
  const errorCount = issues.filter((i) => i.severity === 'error').length
  const warnCount = issues.filter((i) => i.severity === 'warning').length

  function scrollToSection(id: SettingsSectionId) {
    setActiveSection(id)
    const root = scrollRef.current
    const el = root?.querySelector(`#settings-${id}`)
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function exportJson() {
    try {
      const json = exportProjectJson(project!)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project!.name.replace(/\s+/g, '_')}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      alert(String(e))
    }
  }

  async function onImportFile(file: File) {
    const text = await file.text()
    const result = parseImportedJson(text)
    if (!result.ok) {
      setImportErrors(result.errors)
      scrollToSection('data')
      return
    }
    setImportErrors([])
    setProject(result.project)
    await persist()
    if (result.warnings.length) {
      alert(`Imported with warnings:\n${result.warnings.join('\n')}`)
    }
  }

  return (
    <PageLayout>
      <header className="mb-4 flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Project Settings</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Engine tuning, AI replies, presets, and project file I/O.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveStatusPill status={saveStatus} />
          <Button size="sm" onClick={() => void persist()}>
            Save now
          </Button>
          <Button size="sm" variant="secondary" onClick={exportJson}>
            Export
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => fileRef.current?.click()}
          >
            Import
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void onImportFile(f)
            }}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-4">
        <nav
          className="flex w-44 shrink-0 flex-col gap-0.5"
          aria-label="Settings sections"
        >
          {SETTINGS_SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id)}
              className={cn(
                'flex h-8 items-center rounded-md px-2 text-left text-sm font-medium transition-colors',
                activeSection === section.id
                  ? 'bg-panel-elevated text-foreground'
                  : 'text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground',
              )}
            >
              <span className="min-w-0 truncate">{section.label}</span>
              {section.id === 'validation' && issues.length > 0 ? (
                <span
                  className={cn(
                    'ml-auto shrink-0 rounded px-1.5 py-px text-[10px] font-semibold',
                    errorCount > 0
                      ? 'bg-ce-negative/15 text-ce-negative'
                      : 'bg-ce-warning/15 text-ce-warning',
                  )}
                >
                  {issues.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <PageScroll
          className="min-h-0 flex-1"
          viewportClassName="scroll-smooth pr-1"
          viewportRef={scrollRef}
        >
          <div className="mx-auto w-full max-w-2xl space-y-5 pb-6">
            <SettingsCard
              id="general"
              title="General"
              description="Identity and metadata for this project file."
            >
              <WriterFields project={project} patchProject={patchProject} />
            </SettingsCard>

            <SettingsCard
              id="scoring"
              title="Scoring"
              description="How turn outcomes are bucketed and how score components are capped."
            >
              <ScoringSettings project={project} patchProject={patchProject} />
            </SettingsCard>

            <SettingsCard
              id="simulation"
              title="Simulation"
              description="Global behavior for play mode and batch runs."
            >
              <SwitchRow
                label="Deterministic mode"
                tooltip="Disable random variance in scoring (recommended for balance batch)."
                checked={project.settings.deterministicMode}
                onCheckedChange={(checked) =>
                  patchProject((p) => {
                    p.settings.deterministicMode = checked
                  })
                }
              />
              <div className="space-y-1">
                <span className="block text-xs font-medium text-muted-foreground">
                  Scoring perspective
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Whose relationship view weights the turn score: target→actor
                  (default), actor view, or blend.
                </p>
                <SegmentedControl
                  options={[
                    { value: 'target', label: 'Target' },
                    { value: 'actor', label: 'Actor' },
                    { value: 'blend', label: 'Blend' },
                  ]}
                  value={project.settings.scoringPerspective ?? 'target'}
                  onChange={(v) =>
                    patchProject((p) => {
                      p.settings.scoringPerspective = v as
                        | 'target'
                        | 'actor'
                        | 'blend'
                    })
                  }
                />
              </div>
            </SettingsCard>

            <SettingsCard
              id="ai"
              title="AI dialogue"
              description="Optional Gemini rewrite for NPC lines in Simulation (browser key; not stored in export)."
            >
              <AiDialogueSettings
                project={project}
                patchProject={patchProject}
                geminiApiKeyInput={geminiApiKeyInput}
                geminiKeySource={geminiKeySource}
                llmTestStatus={llmTestStatus}
                llmTesting={llmTesting}
                onGeminiKeyChange={(v) => {
                  setGeminiApiKeyInput(v)
                  setStoredGeminiApiKey(v)
                  setLlmTestStatus(null)
                }}
                onTest={() => {
                  setLlmTesting(true)
                  setLlmTestStatus(null)
                  void testGeminiConnection(project).then((r) => {
                    setLlmTesting(false)
                    setLlmTestStatus(
                      r.ok
                        ? `OK — model replied: “${r.text}”`
                        : `Failed: ${r.error}`,
                    )
                  })
                }}
              />
            </SettingsCard>

            <SettingsCard
              id="presets"
              title="Presets"
              description="Load a built-in content library or reset to the small starter demo."
            >
              <ProjectPresetsPanel variant="embedded" />
            </SettingsCard>

            <SettingsCard
              id="data"
              title="Import & export"
              description="Full project JSON — definitions, dialogue, characters, and sessions."
            >
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={exportJson}>
                  Download JSON
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => fileRef.current?.click()}
                >
                  Upload JSON
                </Button>
              </div>
              {importErrors.length > 0 ? (
                <ul className="rounded-md border border-ce-negative/30 bg-ce-negative/5 p-3 text-sm text-ce-negative">
                  {importErrors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              ) : null}
            </SettingsCard>

            <SettingsCard
              id="validation"
              title="Validation"
              description="Reference checks across acts, lines, characters, and rules."
            >
              <ValidationPanel
                issues={issues}
                errorCount={errorCount}
                warnCount={warnCount}
              />
            </SettingsCard>
          </div>
        </PageScroll>
      </div>
    </PageLayout>
  )
}

function SettingsCard({
  id,
  title,
  description,
  children,
}: {
  id: SettingsSectionId
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section
      id={`settings-${id}`}
      className="scroll-mt-3 rounded-lg border border-border bg-panel p-4"
    >
      <div className="mb-4 border-b border-border pb-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function WriterFields({
  project,
  patchProject,
}: {
  project: Project
  patchProject: ReturnType<typeof useProjectStore.getState>['patchProject']
}) {
  return (
    <>
      <div>
        <Label>Project name</Label>
        <Input
          value={project.name}
          onChange={(e) =>
            patchProject((p) => {
              p.name = e.target.value
            })
          }
        />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
        <MetaItem label="Origin" value={project.origin ?? 'custom'} />
        <MetaItem label="Schema" value={`v${project.schemaVersion}`} />
        <MetaItem
          label="Updated"
          value={new Date(project.updatedAt).toLocaleString()}
        />
        <MetaItem
          label="Characters"
          value={String(project.characters.length)}
        />
        <MetaItem
          label="Dialogue acts"
          value={String(project.dialogueActs.length)}
        />
        <MetaItem
          label="Lines"
          value={String(project.dialogueLines.length)}
        />
      </dl>
    </>
  )
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  )
}

function ScoringSettings({
  project,
  patchProject,
}: {
  project: Project
  patchProject: ReturnType<typeof useProjectStore.getState>['patchProject']
}) {
  const tierKeys = Object.keys(TIER_THRESHOLD_LABELS) as Array<
    keyof typeof TIER_THRESHOLD_LABELS
  >
  const capKeys = Object.keys(
    COMPONENT_CAP_LABELS,
  ) as Array<keyof typeof COMPONENT_CAP_LABELS>

  return (
    <>
      <div>
        <h4 className="mb-2 text-xs font-medium text-foreground">
          Outcome tier thresholds
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          {tierKeys.map((key) => (
            <div key={key}>
              <Label>{TIER_THRESHOLD_LABELS[key]}</Label>
              <NumberInput
                min={0}
                max={100}
                value={project.settings.tierThresholds[key]}
                onChange={(v) =>
                  patchProject((p) => {
                    p.settings.tierThresholds[key] = v
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-1 text-xs font-medium text-foreground">
          Component score caps
        </h4>
        <p className="mb-3 text-[11px] text-muted-foreground">
          Maximum contribution of each scoring component per turn.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {capKeys.map((key) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-editor-shell px-2 py-1.5"
            >
              <span className="min-w-0 flex-1 text-xs text-foreground">
                {COMPONENT_CAP_LABELS[key]}
              </span>
              <NumberInput
                className="w-20 shrink-0"
                min={0}
                max={99}
                value={project.settings.componentCaps[key]}
                onChange={(v) =>
                  patchProject((p) => {
                    p.settings.componentCaps[key] = v
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function AiDialogueSettings({
  project,
  patchProject,
  geminiApiKeyInput,
  geminiKeySource,
  llmTestStatus,
  llmTesting,
  onGeminiKeyChange,
  onTest,
}: {
  project: Project
  patchProject: ReturnType<typeof useProjectStore.getState>['patchProject']
  geminiApiKeyInput: string
  geminiKeySource: ReturnType<typeof getGeminiApiKeySource>
  llmTestStatus: string | null
  llmTesting: boolean
  onGeminiKeyChange: (value: string) => void
  onTest: () => void
}) {
  return (
    <>
      <p className="text-[11px] text-muted-foreground">
        After the engine selects a line, Gemini can rewrite NPC reply text in
        Simulation. Set{' '}
        <code className="text-[10px]">VITE_GEMINI_API_KEY</code> in{' '}
        <code className="text-[10px]">.env.local</code> as a fallback.
        Deterministic mode disables AI lines.
      </p>
      <div>
        <Label htmlFor="gemini-api-key">API key</Label>
        <Input
          id="gemini-api-key"
          type="password"
          autoComplete="off"
          value={geminiApiKeyInput}
          placeholder="Paste your Gemini API key"
          onChange={(e) => onGeminiKeyChange(e.target.value)}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Key status:{' '}
          <strong>
            {getGeminiApiKey()
              ? geminiKeySource === 'settings'
                ? 'Set (saved in this browser)'
                : 'Set (from .env)'
              : 'Not set — template lines only'}
          </strong>
        </p>
      </div>
      <SwitchRow
        label="Enabled"
        checked={project.settings.llm.enabled}
        onCheckedChange={(checked) =>
          patchLlmRepliesEnabled(patchProject, checked)
        }
      />
      <div>
        <Label>Model</Label>
        <Input
          value={project.settings.llm.model}
          onChange={(e) =>
            patchProject((p) => {
              p.settings.llm.model = e.target.value
            })
          }
          placeholder="gemini-3.8-flash"
        />
      </div>
      <SliderControl
        label="Temperature"
        min={0}
        max={2}
        step={0.05}
        value={project.settings.llm.temperature}
        onChange={(v) =>
          patchProject((p) => {
            p.settings.llm.temperature = v
          })
        }
        formatValue={(v) => v.toFixed(2)}
      />
      <div>
        <Label>History turns</Label>
        <NumberInput
          min={0}
          max={30}
          value={project.settings.llm.historyTurns}
          onChange={(v) =>
            patchProject((p) => {
              p.settings.llm.historyTurns = v
            })
          }
        />
      </div>
      <TextareaField
        label="Style notes"
        value={project.settings.llm.styleNotes}
        onChange={(e) =>
          patchProject((p) => {
            p.settings.llm.styleNotes = e.target.value
          })
        }
        rows={3}
        placeholder="Optional tone or vocabulary guidance for all NPC lines."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={llmTesting || !getGeminiApiKey()}
          onClick={onTest}
        >
          {llmTesting ? 'Testing…' : 'Test connection'}
        </Button>
        {llmTestStatus ? (
          <span
            className={cn(
              'text-xs',
              llmTestStatus.startsWith('OK')
                ? 'text-foreground'
                : 'text-ce-negative',
            )}
          >
            {llmTestStatus}
          </span>
        ) : null}
      </div>
    </>
  )
}

function SaveStatusPill({ status }: { status: string }) {
  const label =
    status === 'saved'
      ? 'Saved'
      : status === 'saving'
        ? 'Saving…'
        : status === 'error'
          ? 'Save failed'
          : 'Unsaved'

  const color =
    status === 'saved'
      ? 'text-ce-positive'
      : status === 'error'
        ? 'text-ce-negative'
        : 'text-ce-warning'

  const icon =
    status === 'saving' ? (
      <CircleNotch size={14} weight="bold" className="animate-spin" />
    ) : status === 'saved' ? (
      <CloudCheck size={14} weight="bold" />
    ) : status === 'error' ? (
      <CloudSlash size={14} weight="bold" />
    ) : (
      <Cloud size={14} weight="bold" />
    )

  return (
    <span
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-panel px-2.5 text-xs font-medium',
        color,
      )}
      role="status"
    >
      {icon}
      {label}
    </span>
  )
}

function ValidationPanel({
  issues,
  errorCount,
  warnCount,
}: {
  issues: ReferenceIssue[]
  errorCount: number
  warnCount: number
}) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No issues found — project references look consistent.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-xs">
        {errorCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-ce-negative">
            <WarningCircle size={14} weight="bold" aria-hidden />
            {errorCount} error{errorCount === 1 ? '' : 's'}
          </span>
        ) : null}
        {warnCount > 0 ? (
          <span className="text-ce-warning">
            {warnCount} warning{warnCount === 1 ? '' : 's'}
          </span>
        ) : null}
      </div>
      <ul className="max-h-64 space-y-1 overflow-y-auto rounded-md border border-border bg-editor-shell p-2 text-xs euclid-native-scroll">
        {issues.map((issue, idx) => (
          <li
            key={`${issue.entityId}-${idx}`}
            className={cn(
              'rounded px-2 py-1',
              issue.severity === 'error'
                ? 'text-ce-negative'
                : 'text-ce-warning',
            )}
          >
            <span className="font-medium">{issue.entityName}</span>
            <span className="text-muted-foreground"> · {issue.entityType}</span>
            <p className="mt-0.5 text-foreground/90">{issue.message}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}