import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { conditionIsEmpty } from '../../lib/conditionTree'
import { DependencyDialog } from '../../components/DependencyDialog'
import { RuleBuilder } from '../../components/RuleBuilder'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { CompactSelect } from '../../components/ui/compact-select'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { SwitchRow } from '../../components/ui/switch-row'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import { newId } from '../../schema/ids'
import type { ActionDefinition } from '../../schema/entities'
import { narrativeEffects } from '../../lib/narrativeHelpers'
import { PageLayout } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'

export function InteractionsPage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const del = useDeleteWithDeps('actions')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!project) return []
    return project.actions.map((a) => ({
      ...a,
      subtitle: project.categories.find((c) => c.id === a.categoryId)?.name,
    }))
  }, [project])

  const selected = useMemo(
    () => items.find((a) => a.id === selectedId),
    [items, selectedId],
  )

  const filterGroups = useMemo((): CollectionFilterGroup<
    (typeof items)[number]
  >[] => {
    if (!project) return []
    return [
      {
        id: 'category',
        label: 'Category',
        options: [
          { value: '', label: 'All' },
          ...project.categories.map((c) => ({ value: c.id, label: c.name })),
          { value: '__none__', label: 'Uncategorized' },
        ],
        match: (item, v) => {
          if (!v) return true
          if (v === '__none__') return !item.categoryId
          return item.categoryId === v
        },
      },
      {
        id: 'kind',
        label: 'Type',
        options: [
          { value: '', label: 'All' },
          { value: 'ends', label: 'Ends conversation' },
          { value: 'initiative', label: 'Initiative' },
          { value: 'reactive', label: 'Reactive' },
          { value: 'gated', label: 'Has eligibility rules' },
        ],
        match: (item, v) => {
          if (!v) return true
          if (v === 'ends') return item.endsConversation === true
          if (v === 'initiative') return item.tags.includes('initiative')
          if (v === 'reactive') return item.tags.includes('reactive')
          if (v === 'gated') return !conditionIsEmpty(item.eligibility)
          return true
        },
      },
    ]
  }, [project])

  if (!project) return null

  return (
    <PageLayout>
      <h2 className="mb-4 shrink-0 text-lg font-semibold">Interactions</h2>
      <CollectionView
        title="Actions"
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={() => {
          const a: ActionDefinition = {
            id: newId('action'),
            name: 'New action',
            description: '',
            tags: [],
            baseScore: 0,
            effects: [],
            enabled: true,
            sortOrder: items.length,
            eligibility: { type: 'group', op: 'AND', children: [] },
            endsConversation: false,
          }
          addItem('actions', a)
          setSelectedId(a.id)
        }}
        onDuplicate={(id) =>
          duplicateItem('actions', id, (item) => ({
            ...item,
            id: newId('action'),
            name: `${item.name} (copy)`,
          }))
        }
        onToggle={(id) => {
          const a = items.find((x) => x.id === id)
          if (a) updateItem('actions', id, { enabled: !a.enabled })
        }}
        onDelete={(id) => {
          const a = items.find((x) => x.id === id)
          del.requestDelete(id, a?.name ?? id)
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => reorderItems('actions', ids)}
        filterGroups={filterGroups}
        getSearchText={(a) =>
          [a.name, a.id, a.description, a.tags.join(' '), a.subtitle]
            .filter(Boolean)
            .join(' ')
        }
        renderSubtitle={(a) => a.subtitle}
        emptyHint="Create conversational actions players can choose."
        detail={
          selected ? (
            <ActionEditor
              action={selected}
              project={project}
              onChange={(patch) => updateItem('actions', selected.id, patch)}
            />
          ) : undefined
        }
      />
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

function ActionEditor({
  action,
  project,
  onChange,
}: {
  action: ActionDefinition
  project: NonNullable<ReturnType<typeof useProjectStore.getState>['project']>
  onChange: (p: Partial<ActionDefinition>) => void
}) {
  return (
    <div className="max-w-xl space-y-3">
      <h3 className="font-medium">{action.name}</h3>
      <div>
        <Label>Name</Label>
        <Input
          value={action.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      <div>
        <Label>Description</Label>
        <TextArea
          value={action.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </div>
      <div>
        <Label>Base score (-15 to 15)</Label>
        <Input
          type="number"
          value={action.baseScore}
          onChange={(e) => onChange({ baseScore: Number(e.target.value) })}
        />
      </div>
      <InspectorSelect
        label="Required skill"
        allowEmpty
        value={action.requiredSkillId ?? ''}
        options={project.skills.map((s) => ({ value: s.id, label: s.name }))}
        onChange={(v) =>
          onChange({ requiredSkillId: v || undefined })
        }
      />
      <InspectorSelect
        label="Target preference"
        allowEmpty
        value={action.targetPreferenceId ?? ''}
        options={project.preferences.map((s) => ({
          value: s.id,
          label: s.name,
        }))}
        onChange={(v) =>
          onChange({ targetPreferenceId: v || undefined })
        }
      />
      <div>
        <Label>Min familiarity</Label>
        <Input
          type="number"
          value={action.minFamiliarity ?? ''}
          onChange={(e) =>
            onChange({
              minFamiliarity: e.target.value
                ? Number(e.target.value)
                : undefined,
            })
          }
        />
      </div>
      <SwitchRow
        label="Ends conversation"
        checked={action.endsConversation ?? false}
        onCheckedChange={(checked) => onChange({ endsConversation: checked })}
      />
      <p className="text-xs font-medium text-muted-foreground">
        Narrative (session topic &amp; flags)
      </p>
      <InspectorSelect
        label="Set session topic (interest)"
        allowEmpty
        value={action.narrative?.topicInterestId ?? ''}
        options={project.interests.map((i) => ({
          value: i.id,
          label: i.name,
        }))}
        onChange={(v) =>
          onChange({
            narrative: narrativeEffects({
              ...action.narrative,
              topicInterestId: v || undefined,
            }),
          })
        }
      />
      <Label>On use: add session flags</Label>
      <div className="flex flex-wrap gap-2">
        {project.narrativeFlags.map((f) => {
          const on = (action.narrative?.addSessionFlags ?? []).includes(f.id)
          return (
            <button
              key={f.id}
              type="button"
              className={`rounded border px-2 py-0.5 text-xs ${
                on
                  ? 'border-accent bg-accent/20'
                  : 'border-border text-muted-foreground'
              }`}
              onClick={() => {
                const cur = action.narrative?.addSessionFlags ?? []
                const next = on
                  ? cur.filter((x) => x !== f.id)
                  : [...cur, f.id]
                onChange({
                  narrative: narrativeEffects({
                    ...action.narrative,
                    addSessionFlags: next,
                  }),
                })
              }}
            >
              {f.name}
            </button>
          )
        })}
      </div>
      <Label>On use: add relationship flags (actor → target)</Label>
      <div className="flex flex-wrap gap-2">
        {project.narrativeFlags.map((f) => {
          const on = (action.narrative?.addRelationshipFlags ?? []).includes(
            f.id,
          )
          return (
            <button
              key={f.id}
              type="button"
              className={`rounded border px-2 py-0.5 text-xs ${
                on
                  ? 'border-accent bg-accent/20'
                  : 'border-border text-muted-foreground'
              }`}
              onClick={() => {
                const cur = action.narrative?.addRelationshipFlags ?? []
                const next = on
                  ? cur.filter((x) => x !== f.id)
                  : [...cur, f.id]
                onChange({
                  narrative: narrativeEffects({
                    ...action.narrative,
                    addRelationshipFlags: next,
                  }),
                })
              }}
            >
              {f.name}
            </button>
          )
        })}
      </div>
      <div>
        <Label>Tags (comma-separated)</Label>
        <Input
          value={action.tags.join(', ')}
          onChange={(e) =>
            onChange({
              tags: e.target.value
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Eligibility (IF)</p>
        <RuleBuilder
          value={action.eligibility}
          project={project}
          onChange={(v) => onChange({ eligibility: v })}
        />
      </div>
      <div>
        <Label>Default effects (JSON-like rows)</Label>
        <EffectsEditor
          effects={action.effects}
          onChange={(effects) => onChange({ effects })}
        />
      </div>
    </div>
  )
}

function EffectsEditor({
  effects,
  onChange,
}: {
  effects: ActionDefinition['effects']
  onChange: (e: ActionDefinition['effects']) => void
}) {
  return (
    <div className="space-y-2">
      {effects.map((eff, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 text-xs">
          <CompactSelect
            className="w-40"
            value={eff.who}
            options={[
              'actor',
              'target',
              'relationship_ab',
              'relationship_ba',
            ].map((w) => ({ value: w, label: w }))}
            onChange={(v) => {
              const next = [...effects]
              next[i] = { ...eff, who: v as typeof eff.who }
              onChange(next)
            }}
          />
          <Input
            className="w-24"
            value={eff.field}
            onChange={(e) => {
              const next = [...effects]
              next[i] = { ...eff, field: e.target.value }
              onChange(next)
            }}
          />
          <Input
            type="number"
            className="w-16"
            value={eff.delta}
            onChange={(e) => {
              const next = [...effects]
              next[i] = { ...eff, delta: Number(e.target.value) }
              onChange(next)
            }}
          />
        </div>
      ))}
      <button
        type="button"
        className="text-xs text-foreground/80"
        onClick={() =>
          onChange([
            ...effects,
            { who: 'target', field: 'mood', delta: 1 },
          ])
        }
      >
        + Add effect
      </button>
    </div>
  )
}