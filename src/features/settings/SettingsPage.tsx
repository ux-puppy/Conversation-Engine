import { useRef, useState } from 'react'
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
import { exportProjectJson, parseImportedJson } from '../../persistence/importExport'
import { validateProject } from '../../validation/references'
import { useProjectStore } from '../../store/projectStore'

export function SettingsPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const setProject = useProjectStore((s) => s.setProject)
  const resetToStarter = useProjectStore((s) => s.resetToStarter)
  const resetToMasterLibrary = useProjectStore((s) => s.resetToMasterLibrary)
  const resetToMasterLite = useProjectStore((s) => s.resetToMasterLite)
  const persist = useProjectStore((s) => s.persist)
  const saveStatus = useProjectStore((s) => s.saveStatus)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [llmTestStatus, setLlmTestStatus] = useState<string | null>(null)
  const [llmTesting, setLlmTesting] = useState(false)
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState(
    () => getStoredGeminiApiKey() ?? '',
  )
  const geminiKeySource = getGeminiApiKeySource()

  if (!project) return null

  const issues = validateProject(project)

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
      return
    }
    setImportErrors([])
    setProject(result.project)
    await persist()
    if (result.warnings.length)
      alert(`Imported with warnings:\n${result.warnings.join('\n')}`)
  }

  return (
    <div className="max-w-lg space-y-6">
      <h2 className="text-lg font-semibold">Project Settings</h2>
      <p className="text-sm text-muted-foreground">
        Save status: <strong>{saveStatus}</strong>
      </p>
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
      <section className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium">Outcome tier thresholds</h3>
        {(
          [
            ['negativeMax', 'Negative max'],
            ['neutralMax', 'Neutral max'],
            ['positiveMax', 'Positive max'],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <Label>{label}</Label>
            <Input
              type="number"
              value={project.settings.tierThresholds[key]}
              onChange={(e) =>
                patchProject((p) => {
                  p.settings.tierThresholds[key] = Number(e.target.value)
                })
              }
            />
          </div>
        ))}
      </section>
      <section className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium">Component score caps</h3>
        {Object.entries(project.settings.componentCaps).map(([key, val]) => (
          <div key={key} className="flex items-center gap-2">
            <span className="w-40 text-xs">{key}</span>
            <Input
              type="number"
              className="w-20"
              value={val}
              onChange={(e) =>
                patchProject((p) => {
                  ;(p.settings.componentCaps as Record<string, number>)[key] =
                    Number(e.target.value)
                })
              }
            />
          </div>
        ))}
      </section>
      <section className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium">Scoring perspective</h3>
        <p className="text-xs text-muted-foreground">
          Relationship context for turn scores: target→actor (default), actor view,
          or blend.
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
      </section>
      <SwitchRow
        className="max-w-md"
        label="Deterministic mode (disable random variance)"
        checked={project.settings.deterministicMode}
        onCheckedChange={(checked) =>
          patchProject((p) => {
            p.settings.deterministicMode = checked
          })
        }
      />
      <section className="max-w-md space-y-3 border-t border-border pt-4">
        <h3 className="text-sm font-medium">AI dialogue (Gemini)</h3>
        <p className="text-xs text-muted-foreground">
          NPC reply text in Simulation is rewritten by Gemini after the engine
          picks the action. The key is kept in this browser only (not saved in
          project export). You can also set{' '}
          <code className="text-[11px]">VITE_GEMINI_API_KEY</code> in{' '}
          <code className="text-[11px]">.env.local</code> as a fallback.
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
            onChange={(e) => {
              const v = e.target.value
              setGeminiApiKeyInput(v)
              setStoredGeminiApiKey(v)
              setLlmTestStatus(null)
            }}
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
            patchProject((p) => {
              p.settings.llm.enabled = checked
            })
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
            disabled={llmTesting || !getGeminiApiKey()}
            onClick={() => {
              setLlmTesting(true)
              setLlmTestStatus(null)
              void testGeminiConnection(project).then((r) => {
                setLlmTesting(false)
                setLlmTestStatus(
                  r.ok ? `OK — model replied: “${r.text}”` : `Failed: ${r.error}`,
                )
              })
            }}
          >
            {llmTesting ? 'Testing…' : 'Test connection'}
          </Button>
          {llmTestStatus ? (
            <span
              className={`text-xs ${llmTestStatus.startsWith('OK') ? 'text-foreground' : 'text-ce-negative'}`}
            >
              {llmTestStatus}
            </span>
          ) : null}
        </div>
      </section>
      <section className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium">Project presets</h3>
        <p className="text-xs text-muted-foreground">
          Replace all project content with a built-in catalog. Your project name
          is kept; everything else is overwritten.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              if (
                confirm(
                  'Load Social Simulation Master Library? This replaces all definitions, rules, dialogue, and characters.',
                )
              ) {
                resetToMasterLibrary()
              }
            }}
          >
            Load Master Library
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (
                confirm(
                  'Load Master Library (Lite)? ~20% of catalog content for easier tuning.',
                )
              ) {
                resetToMasterLite()
              }
            }}
          >
            Load Master Library (Lite)
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Reset entire project to starter content?')) {
                resetToStarter()
              }
            }}
          >
            Reset to starter project
          </Button>
        </div>
      </section>
      <section className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button onClick={() => void persist()}>Save now</Button>
        <Button variant="secondary" onClick={exportJson}>
          Export JSON
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          Import JSON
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
      </section>
      {importErrors.length > 0 && (
        <ul className="text-sm text-ce-negative">
          {importErrors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}
      {issues.length > 0 && (
        <section>
          <h3 className="text-sm font-medium">Validation</h3>
          <ul className="mt-2 text-xs">
            {issues.map((i, idx) => (
              <li
                key={idx}
                className={
                  i.severity === 'error'
                    ? 'text-ce-negative'
                    : 'text-ce-warning'
                }
              >
                {i.entityName}: {i.message}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}