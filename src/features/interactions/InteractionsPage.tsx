import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { conditionIsEmpty } from '../../lib/conditionTree'
import { emotionalEffectFields } from '../../lib/emotionalFeelings'
import { formatEffectFieldLabel } from '../../lib/effectFieldLabels'
import { DependencyDialog } from '../../components/DependencyDialog'
import { RuleBuilder } from '../../components/RuleBuilder'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { CompactSelect } from '../../components/ui/compact-select'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { SwitchRow } from '../../components/ui/switch-row'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import { newId } from '../../schema/ids'
import {
  ActionDefinitionSchema,
  StateEffectSchema,
  type ActionDefinition,
  type Project,
} from '../../schema/entities'
import { narrativeEffects } from '../../lib/narrativeHelpers'
import { TagMultiSelect } from '../../components/TagMultiSelect'
import { PageLayout } from '../../components/PageLayout'
import { collectProjectTagSuggestions } from '../../lib/projectTags'
import { useProjectStore } from '../../store/projectStore'

export function InteractionsPage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const del = useDeleteWithDeps('dialogueActs')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!project) return []
    return project.dialogueActs.map((a) => ({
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
          { value: 'gated', label: 'Has eligibility conditions' },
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
      <h2 className="mb-4 shrink-0 text-lg font-semibold">Dialogue Acts</h2>
      <CollectionView
        title="Acts"
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={() => {
          const a = ActionDefinitionSchema.parse({
            id: newId('action'),
            name: 'New act',
            intent: 'inform',
            description: '',
            tags: [],
            baseWeight: 10,
            baseScore: 0,
            effects: [],
            enabled: true,
            sortOrder: items.length,
            eligibility: { type: 'group', op: 'AND', children: [] },
            endsConversation: false,
          })
          addItem('dialogueActs', a)
          setSelectedId(a.id)
        }}
        onDuplicate={(id) =>
          duplicateItem('dialogueActs', id, (item) => ({
            ...item,
            id: newId('action'),
            name: `${item.name} (copy)`,
          }))
        }
        onToggle={(id) => {
          const a = items.find((x) => x.id === id)
          if (a) updateItem('dialogueActs', id, { enabled: !a.enabled })
        }}
        onDelete={(id) => {
          const a = items.find((x) => x.id === id)
          del.requestDelete(id, a?.name ?? id)
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => reorderItems('dialogueActs', ids)}
        filterGroups={filterGroups}
        getSearchText={(a) =>
          [a.name, a.id, a.description, a.tags.join(' '), a.subtitle]
            .filter(Boolean)
            .join(' ')
        }
        renderSubtitle={(a) => a.subtitle}
        emptyHint="Taxonomy of planner intents (weights, eligibility, effects)."
        detail={
          selected ? (
            <ActionEditor
              action={selected}
              project={project}
              onChange={(patch) => updateItem('dialogueActs', selected.id, patch)}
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
  const tagSuggestions = useMemo(
    () => collectProjectTagSuggestions(project),
    [project],
  )
  return (
    <div className="w-full min-w-0 max-w-3xl space-y-5">
      <h3 className="font-medium">{action.name}</h3>
      <div>
        <Label>Intent slug</Label>
        <Input
          value={action.intent}
          onChange={(e) => onChange({ intent: e.target.value })}
        />
      </div>
      <div>
        <Label>Planner base weight (0–100)</Label>
        <Input
          type="number"
          value={action.baseWeight ?? 10}
          onChange={(e) => onChange({ baseWeight: Number(e.target.value) })}
        />
      </div>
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
      <TagMultiSelect
        value={action.tags}
        suggestions={tagSuggestions}
        hint="Used for scoring, topics, and NPC reply matching."
        onChange={(tags) => onChange({ tags })}
      />
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">Eligibility (when)</h3>
        <p className="text-xs text-muted-foreground">
          Conditions must pass before the planner can choose this act for a
          character.
        </p>
        <RuleBuilder
          value={action.eligibility}
          project={project}
          onChange={(v) => onChange({ eligibility: v })}
        />
      </section>
      <div>
        <Label>Default effects (JSON-like rows)</Label>
        <EffectsEditor
          project={project}
          effects={action.effects}
          onChange={(effects) => onChange({ effects })}
        />
      </div>
    </div>
  )
}

function EffectsEditor({
  project,
  effects,
  onChange,
}: {
  project: Project
  effects: ActionDefinition['effects']
  onChange: (e: ActionDefinition['effects']) => void
}) {
  const fieldOptions = emotionalEffectFields(project).map((f) => ({
    value: f,
    label: formatEffectFieldLabel(project, f),
  }))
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
          <CompactSelect
            className="w-36"
            value={eff.field}
            options={fieldOptions}
            onChange={(v) => {
              const next = [...effects]
              next[i] = { ...eff, field: v }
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
            StateEffectSchema.parse({
              who: 'target',
              field: 'mood',
              delta: 1,
            }),
          ])
        }
      >
        + Add effect
      </button>
    </div>
  )
}