import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { DependencyDialog } from '../../components/DependencyDialog'
import { RuleBuilder } from '../../components/RuleBuilder'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import { newId } from '../../schema/ids'
import type { RuleDefinition } from '../../schema/entities'
import { emptyConditionGroup } from '../../schema/conditions'
import { memoryCapture, narrativeEffects } from '../../lib/narrativeHelpers'
import { PageLayout } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'

export function RulesPage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const del = useDeleteWithDeps('rules')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!project) return []
    return project.rules.map((r) => ({
      ...r,
      name: r.name,
      subtitle: r.scope,
    }))
  }, [project?.rules])

  const selected = useMemo(
    () => project?.rules.find((r) => r.id === selectedId),
    [project?.rules, selectedId],
  )

  const filterGroups = useMemo((): CollectionFilterGroup<
    (typeof items)[number]
  >[] => {
    return [
      {
        id: 'scope',
        label: 'Scope',
        options: [
          { value: '', label: 'All' },
          { value: 'turn', label: 'Turn scoring' },
          { value: 'eligibility', label: 'Eligibility (block)' },
          { value: 'memory', label: 'Memory capture' },
        ],
        match: (item, v) => !v || item.scope === v,
      },
      {
        id: 'memory',
        label: 'Memory',
        options: [
          { value: '', label: 'All' },
          { value: 'yes', label: 'Creates memory' },
          { value: 'no', label: 'No memory' },
        ],
        match: (item, v) => {
          if (!v) return true
          const has = Boolean(item.memoryCapture)
          return v === 'yes' ? has : !has
        },
      },
    ]
  }, [])

  if (!project) return null

  return (
    <PageLayout>
      <h2 className="mb-4 shrink-0 text-lg font-semibold">Conversation Rules</h2>
      <CollectionView
        title="Rules"
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={() => {
          const rule: RuleDefinition = {
            id: newId('rule'),
            name: 'New rule',
            conditions: emptyConditionGroup(),
            scoreModifiers: [],
            effects: [],
            priority: project.rules.length,
            scope: 'turn',
            enabled: true,
          }
          addItem('rules', rule)
          setSelectedId(rule.id)
        }}
        onDuplicate={(id) =>
          duplicateItem('rules', id, (item) => ({
            ...item,
            id: newId('rule'),
            name: `${item.name} (copy)`,
          }))
        }
        onToggle={(id) => {
          const r = project.rules.find((x) => x.id === id)
          if (r) updateItem('rules', id, { enabled: !r.enabled })
        }}
        onDelete={(id) => {
          const r = project.rules.find((x) => x.id === id)
          del.requestDelete(id, r?.name ?? id)
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => {
          reorderItems('rules', ids)
          ids.forEach((id, priority) => updateItem('rules', id, { priority }))
        }}
        filterGroups={filterGroups}
        getSearchText={(r) =>
          [r.name, r.id, r.scope, String(r.priority)].join(' ')
        }
        emptyHint="Add IF/THEN rules that modify scores and state."
        renderSubtitle={(r) => `Priority ${(r as RuleDefinition).priority} · ${(r as RuleDefinition).scope}`}
        detail={
          selected ? (
            <RuleEditor
              rule={selected}
              project={project}
              onChange={(patch) => updateItem('rules', selected.id, patch)}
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

function RuleEditor({
  rule,
  project,
  onChange,
}: {
  rule: RuleDefinition
  project: NonNullable<ReturnType<typeof useProjectStore.getState>['project']>
  onChange: (p: Partial<RuleDefinition>) => void
}) {
  return (
    <div className="max-w-xl space-y-3">
      <div>
        <Label>Name</Label>
        <Input
          value={rule.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      <div className="flex gap-2">
        <div className="min-w-[140px]">
          <InspectorSelect
            label="Scope"
            value={rule.scope}
            segmentThreshold={5}
            options={['turn', 'memory', 'eligibility'].map((s) => ({
              value: s,
              label: s,
            }))}
            onChange={(v) =>
              onChange({ scope: v as RuleDefinition['scope'] })
            }
          />
        </div>
        <div>
          <Label>Priority</Label>
          <Input
            type="number"
            value={rule.priority}
            onChange={(e) => onChange({ priority: Number(e.target.value) })}
          />
        </div>
      </div>
      <RuleBuilder
        value={rule.conditions}
        project={project}
        onChange={(v) => onChange({ conditions: v })}
      />
      <div>
        <Label>THEN score modifiers</Label>
        {rule.scoreModifiers.map((m, i) => (
          <div key={i} className="flex gap-2 mt-1">
            <Input
              value={m.component}
              onChange={(e) => {
                const next = [...rule.scoreModifiers]
                next[i] = { ...m, component: e.target.value }
                onChange({ scoreModifiers: next })
              }}
            />
            <Input
              type="number"
              className="w-20"
              value={m.amount}
              onChange={(e) => {
                const next = [...rule.scoreModifiers]
                next[i] = { ...m, amount: Number(e.target.value) }
                onChange({ scoreModifiers: next })
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="text-xs text-foreground/80 mt-1"
          onClick={() =>
            onChange({
              scoreModifiers: [
                ...rule.scoreModifiers,
                { component: 'traitRuleModifiers', amount: 0 },
              ],
            })
          }
        >
          + Modifier
        </button>
      </div>
      <div className="rounded border border-border p-2">
        <Label>Narrative effects (when rule matches)</Label>
        <div className="mt-1 flex flex-wrap gap-2">
          {project.narrativeFlags.map((f) => {
            const on = (rule.narrativeEffects?.addSessionFlags ?? []).includes(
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
                  const cur = rule.narrativeEffects?.addSessionFlags ?? []
                  const next = on
                    ? cur.filter((x) => x !== f.id)
                    : [...cur, f.id]
                  onChange({
                    narrativeEffects: narrativeEffects({
                      ...rule.narrativeEffects,
                      addSessionFlags: next,
                    }),
                  })
                }}
              >
                +session {f.name}
              </button>
            )
          })}
        </div>
      </div>
      {rule.scope === 'memory' && (
        <div className="rounded border border-border p-2">
          <Label>Memory capture</Label>
          <Input
            placeholder="event type"
            value={rule.memoryCapture?.eventType ?? ''}
            onChange={(e) =>
              onChange({
                memoryCapture: memoryCapture({
                  ...rule.memoryCapture,
                  eventType: e.target.value,
                  contentTemplate:
                    rule.memoryCapture?.contentTemplate ?? '{actor_name} …',
                }),
              })
            }
          />
          <TextArea
            className="mt-1"
            value={rule.memoryCapture?.contentTemplate ?? ''}
            onChange={(e) =>
              onChange({
                memoryCapture: memoryCapture({
                  ...rule.memoryCapture,
                  eventType: rule.memoryCapture?.eventType ?? 'event',
                  contentTemplate: e.target.value,
                }),
              })
            }
          />
        </div>
      )}
    </div>
  )
}