import { useMemo, useState } from 'react'
import { RuleBuilder } from '../../components/RuleBuilder'
import { SegmentedControl } from '../../components/ui/segmented-control'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { DependencyDialog } from '../../components/DependencyDialog'
import { Label, TextArea } from '../../components/ui/Input'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { SwitchRow } from '../../components/ui/switch-row'
import { renderDialogue } from '../../dialogue/select'
import { conditionIsEmpty } from '../../lib/conditionTree'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import { newId } from '../../schema/ids'
import type {
  ActionDefinition,
  DialogueTemplate,
  OutcomeTier,
  Project,
} from '../../schema/entities'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'

export function DialoguePage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const del = useDeleteWithDeps('dialogueTemplates')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pageView, setPageView] = useState<'list' | 'coverage'>('list')
  const [coverageFilter, setCoverageFilter] = useState<{
    role: 'perform' | 'respond'
    actionId?: string
    triggerId?: string
    tier?: OutcomeTier
  } | null>(null)

  const actionById = useMemo(
    () =>
      new Map(
        (project?.actions ?? []).map((a) => [a.id, a.name] as const),
      ),
    [project?.actions],
  )

  const items = useMemo(() => {
    if (!project) return []
    return project.dialogueTemplates.map((d) => {
    const role = d.lineRole ?? 'perform'
    const tier = d.outcomeTier ? ` · ${d.outcomeTier}` : ''
    let subtitle = role
    if (role === 'perform' && d.actionId) {
      subtitle += ` · ${actionById.get(d.actionId) ?? d.actionId}${tier}`
    } else if (role === 'respond') {
      const trigger = d.respondsToActionId
        ? actionById.get(d.respondsToActionId) ?? d.respondsToActionId
        : 'any'
      const speaker = d.actionId
        ? actionById.get(d.actionId) ?? d.actionId
        : null
      subtitle += ` · after ${trigger}`
      if (speaker) subtitle += ` · speaker: ${speaker}`
      subtitle += tier
    } else {
      subtitle += tier
    }
    return {
      id: d.id,
      name: d.text.slice(0, 48) + (d.text.length > 48 ? '…' : ''),
      subtitle,
      enabled: d.enabled,
      sortOrder: d.sortOrder,
      lineRole: d.lineRole ?? 'perform',
      outcomeTier: d.outcomeTier,
      actionId: d.actionId,
      respondsToActionId: d.respondsToActionId,
      isFallback: d.isFallback,
      fullText: d.text,
    }
    })
  }, [project, actionById])

  const filterGroups = useMemo((): CollectionFilterGroup<
    (typeof items)[number]
  >[] => {
    if (!project) return []
    return [
      {
        id: 'role',
        label: 'Line role',
        options: [
          { value: '', label: 'All' },
          { value: 'perform', label: 'Perform' },
          { value: 'respond', label: 'Respond' },
        ],
        match: (item, v) => !v || item.lineRole === v,
      },
      {
        id: 'tier',
        label: 'Outcome tier',
        options: [
          { value: '', label: 'All' },
          { value: 'negative', label: 'Negative' },
          { value: 'neutral', label: 'Neutral' },
          { value: 'positive', label: 'Positive' },
          { value: 'very_positive', label: 'Very positive' },
          { value: '__any__', label: 'Any tier' },
        ],
        match: (item, v) => {
          if (!v) return true
          if (v === '__any__') return !item.outcomeTier
          return item.outcomeTier === v
        },
      },
      {
        id: 'action',
        label: 'Interaction',
        options: [
          { value: '', label: 'All' },
          ...project.actions.map((a) => ({ value: a.id, label: a.name })),
        ],
        match: (item, v) => {
          if (!v) return true
          return item.actionId === v || item.respondsToActionId === v
        },
      },
      {
        id: 'fallback',
        label: 'Fallback',
        options: [
          { value: '', label: 'All' },
          { value: 'yes', label: 'Fallback only' },
          { value: 'no', label: 'Not fallback' },
        ],
        match: (item, v) => {
          if (!v) return true
          return v === 'yes' ? item.isFallback : !item.isFallback
        },
      },
    ]
  }, [project])

  const selected = useMemo(
    () => project?.dialogueTemplates.find((d) => d.id === selectedId),
    [project?.dialogueTemplates, selectedId],
  )

  const preview = useMemo(() => {
    if (!selected || !project?.characters[0]) return ''
    const a = project.characters[0]
    const b = project.characters[1] ?? a
    return renderDialogue(selected.text, {
      actorName: a.name,
      targetName: b.name,
      topic: 'music',
    })
  }, [selected, project?.characters])

  const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
  const coveragePerform = useMemo(() => {
    if (!project) return new Map<string, Map<string, number>>()
    const grid = new Map<string, Map<string, number>>()
    for (const a of project.actions.filter((x) => !x.endsConversation)) {
      grid.set(a.id, new Map(tiers.map((t) => [t, 0])))
    }
    for (const d of project.dialogueTemplates) {
      if ((d.lineRole ?? 'perform') !== 'perform' || d.isFallback) continue
      if (!d.actionId || !d.outcomeTier) continue
      grid.get(d.actionId)?.set(
        d.outcomeTier,
        (grid.get(d.actionId)?.get(d.outcomeTier) ?? 0) + 1,
      )
    }
    return grid
  }, [project])

  const coverageRespond = useMemo(() => {
    if (!project) return new Map<string, Map<string, number>>()
    const grid = new Map<string, Map<string, number>>()
    for (const a of project.actions.filter((x) => !x.endsConversation)) {
      grid.set(a.id, new Map(tiers.map((t) => [t, 0])))
    }
    for (const d of project.dialogueTemplates) {
      if (d.lineRole !== 'respond' || d.isFallback) continue
      if (!d.respondsToActionId || !d.outcomeTier) continue
      grid.get(d.respondsToActionId)?.set(
        d.outcomeTier,
        (grid.get(d.respondsToActionId)?.get(d.outcomeTier) ?? 0) + 1,
      )
    }
    return grid
  }, [project])

  const listItems = useMemo(() => {
    if (!coverageFilter) return items
    return items.filter((item) => {
      if (coverageFilter.role === 'perform') {
        if (item.lineRole !== 'perform') return false
        if (coverageFilter.actionId && item.actionId !== coverageFilter.actionId)
          return false
      } else {
        if (item.lineRole !== 'respond') return false
        if (
          coverageFilter.triggerId &&
          item.respondsToActionId !== coverageFilter.triggerId
        )
          return false
      }
      if (coverageFilter.tier && item.outcomeTier !== coverageFilter.tier)
        return false
      return true
    })
  }, [items, coverageFilter])

  if (!project) return null

  return (
    <PageLayout>
      <nav className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Dialogue Library</h2>
        <SegmentedControl
          options={[
            { value: 'list', label: 'List' },
            { value: 'coverage', label: 'Coverage' },
          ]}
          value={pageView}
          onChange={(v) => {
            setPageView(v as 'list' | 'coverage')
            setCoverageFilter(null)
          }}
          compact
        />
      </nav>
      {pageView === 'coverage' ? (
        <PageScroll viewportClassName="pr-1">
          <CoverageGrids
            project={project}
            actionById={actionById}
            perform={coveragePerform}
            respond={coverageRespond}
            tiers={tiers}
            onCell={(role, actionId, tier) => {
              setCoverageFilter({
                role,
                actionId: role === 'perform' ? actionId : undefined,
                triggerId: role === 'respond' ? actionId : undefined,
                tier,
              })
              setPageView('list')
            }}
          />
        </PageScroll>
      ) : (
      <CollectionView
        title="Templates"
        items={listItems}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={() => {
          const d: DialogueTemplate = {
            id: newId('dlg'),
            text: '{target_name}, hello from {actor_name}.',
            lineRole: 'perform',
            tags: [],
            enabled: true,
            sortOrder: project.dialogueTemplates.length,
            isFallback: false,
          }
          addItem('dialogueTemplates', d)
          setSelectedId(d.id)
        }}
        onDuplicate={(id) =>
          duplicateItem('dialogueTemplates', id, (item) => {
            const copy: DialogueTemplate = {
              ...item,
              id: newId('dlg'),
              text: `${item.text} (copy)`,
            }
            if ((item.lineRole ?? 'perform') === 'perform' && item.actionId) {
              copy.lineRole = 'respond'
              copy.respondsToActionId = item.actionId
              copy.actionId = undefined
            }
            return copy
          })
        }
        onToggle={(id) => {
          const d = project.dialogueTemplates.find((x) => x.id === id)
          if (d) updateItem('dialogueTemplates', id, { enabled: !d.enabled })
        }}
        onDelete={(id) => {
          const d = project.dialogueTemplates.find((x) => x.id === id)
          del.requestDelete(id, d?.text.slice(0, 30) ?? id)
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => reorderItems('dialogueTemplates', ids)}
        filterGroups={filterGroups}
        renderSubtitle={(item) =>
          'subtitle' in item ? String(item.subtitle) : undefined
        }
        getSearchText={(item) =>
          [
            item.fullText,
            item.name,
            item.id,
            item.subtitle,
            item.actionId,
            item.respondsToActionId,
          ]
            .filter(Boolean)
            .join(' ')
        }
        emptyHint="Author response templates by action and outcome."
        detail={
          selected ? (
            <div className="max-w-xl space-y-3">
              <div>
                <Label>Template text</Label>
                <TextArea
                  rows={4}
                  value={selected.text}
                  onChange={(e) =>
                    updateItem('dialogueTemplates', selected.id, {
                      text: e.target.value,
                    })
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Placeholders: {'{actor_name}'}, {'{target_name}'}, {'{topic}'}
                </p>
              </div>
              <div className="rounded bg-panel-elevated p-2 text-sm">
                <strong>Preview:</strong> {preview}
              </div>
              <InspectorSelect
                label="Line role"
                value={selected.lineRole ?? 'perform'}
                options={[
                  { value: 'perform', label: 'Perform (actor speaks)' },
                  { value: 'respond', label: 'Respond (after player)' },
                ]}
                onChange={(v) => {
                  const role = v as 'perform' | 'respond'
                  updateItem('dialogueTemplates', selected.id, {
                    lineRole: role,
                    ...(role === 'perform'
                      ? { respondsToActionId: undefined }
                      : {}),
                  })
                }}
              />
              {(selected.lineRole ?? 'perform') === 'perform' ? (
                <InspectorSelect
                  label="Action"
                  allowEmpty
                  emptyLabel="Any"
                  value={selected.actionId ?? ''}
                  options={project.actions.map((a) => ({
                    value: a.id,
                    label: a.name,
                  }))}
                  onChange={(v) =>
                    updateItem('dialogueTemplates', selected.id, {
                      actionId: v || undefined,
                    })
                  }
                />
              ) : (
                <>
                  <InspectorSelect
                    label="Speaker's move (NPC action)"
                    allowEmpty
                    emptyLabel="Any speaker move"
                    value={selected.actionId ?? ''}
                    options={project.actions
                      .filter((a) => !a.endsConversation)
                      .map((a) => ({
                        value: a.id,
                        label: a.name,
                      }))}
                    onChange={(v) =>
                      updateItem('dialogueTemplates', selected.id, {
                        actionId: v || undefined,
                      })
                    }
                  />
                  <InspectorSelect
                    label="Responds to action"
                    allowEmpty
                    emptyLabel="Any player action"
                    value={selected.respondsToActionId ?? ''}
                    options={project.actions
                      .filter((a) => !a.endsConversation)
                      .map((a) => ({
                        value: a.id,
                        label: a.name,
                      }))}
                    onChange={(v) =>
                      updateItem('dialogueTemplates', selected.id, {
                        respondsToActionId: v || undefined,
                      })
                    }
                  />
                </>
              )}
              <div className="rounded border border-border p-2">
                <Label className="mb-2 block">Speaker conditions (voice)</Label>
                <RuleBuilder
                  project={project}
                  value={selected.conditions ?? { type: 'group', op: 'AND', children: [] }}
                  onChange={(conditions) =>
                    updateItem('dialogueTemplates', selected.id, {
                      conditions: conditionIsEmpty(conditions)
                        ? undefined
                        : conditions,
                    })
                  }
                />
              </div>
              <InspectorSelect
                label="Outcome tier"
                allowEmpty
                emptyLabel="Any"
                value={selected.outcomeTier ?? ''}
                options={[
                  'negative',
                  'neutral',
                  'positive',
                  'very_positive',
                ].map((t) => ({ value: t, label: t }))}
                onChange={(v) =>
                  updateItem('dialogueTemplates', selected.id, {
                    outcomeTier: (v || undefined) as OutcomeTier | undefined,
                  })
                }
              />
              <SwitchRow
                label="Fallback response"
                checked={selected.isFallback}
                onCheckedChange={(checked) =>
                  updateItem('dialogueTemplates', selected.id, {
                    isFallback: checked,
                  })
                }
              />
            </div>
          ) : undefined
        }
      />
      )}
      <DependencyDialog
        open={!!del.pending}
        itemName={del.pending?.name ?? ''}
        dependents={del.dependents}
        onCancel={del.cancel}
        onRemoveAssignments={del.removeAssignments}
        onReplace={del.replaceWith}
      />
    </PageLayout>
  )
}

function CoverageGrids({
  project,
  actionById,
  perform,
  respond,
  tiers,
  onCell,
}: {
  project: Project
  actionById: Map<string, string>
  perform: Map<string, Map<string, number>>
  respond: Map<string, Map<string, number>>
  tiers: readonly OutcomeTier[]
  onCell: (role: 'perform' | 'respond', actionId: string, tier: OutcomeTier) => void
}) {
  const actions = project.actions.filter((a) => !a.endsConversation)
  return (
    <div className="space-y-6">
      <CoverageGrid
        title="Perform (action × tier)"
        role="perform"
        actions={actions}
        actionById={actionById}
        grid={perform}
        tiers={tiers}
        onCell={onCell}
      />
      <CoverageGrid
        title="Respond (player trigger × tier)"
        role="respond"
        actions={actions}
        actionById={actionById}
        grid={respond}
        tiers={tiers}
        onCell={onCell}
      />
    </div>
  )
}

function CoverageGrid({
  title,
  role,
  actions,
  actionById,
  grid,
  tiers,
  onCell,
}: {
  title: string
  role: 'perform' | 'respond'
  actions: ActionDefinition[]
  actionById: Map<string, string>
  grid: Map<string, Map<string, number>>
  tiers: readonly OutcomeTier[]
  onCell: (role: 'perform' | 'respond', actionId: string, tier: OutcomeTier) => void
}) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <div className="overflow-x-auto rounded border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-panel-elevated">
              <th className="p-2 text-left">Action</th>
              {tiers.map((t) => (
                <th key={t} className="p-2 text-center">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {actions.map((a) => (
              <tr key={a.id} className="border-b border-border/60">
                <td className="p-2">{actionById.get(a.id) ?? a.name}</td>
                {tiers.map((tier) => {
                  const n = grid.get(a.id)?.get(tier) ?? 0
                  const empty = n === 0
                  return (
                    <td key={tier} className="p-1 text-center">
                      <button
                        type="button"
                        className={`min-w-8 rounded px-2 py-1 ${
                          empty
                            ? 'bg-destructive/20 text-destructive'
                            : 'bg-panel-elevated hover:bg-accent/20'
                        }`}
                        onClick={() => onCell(role, a.id, tier)}
                      >
                        {n}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
