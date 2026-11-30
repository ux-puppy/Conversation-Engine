import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { DependencyDialog } from '../../components/DependencyDialog'
import { CompactSelect } from '../../components/ui/compact-select'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { isBuiltinFeelingStatId } from '../../persistence/syncFeelingStats'
import { feelingStatDefaultValue } from '../../persistence/syncFeelingStats'
import {
  isBuiltinRelationshipPropertyId,
  relationshipPropertyDefaultValue,
} from '../../persistence/syncRelationshipProperties'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import type { CollectionKey } from '../../hooks/types'
import { useProjectStore } from '../../store/projectStore'
import { newId } from '../../schema/ids'
import { TagMultiSelect } from '../../components/TagMultiSelect'
import { ToggleChipGroup } from '../../components/ui/toggle-chip-group'
import { collectProjectTagSuggestions } from '../../lib/projectTags'
import type { Project } from '../../schema/entities'
import { createLibraryItem } from './LibrariesPage'

export type LibCollectionKey =
  | 'traits'
  | 'interests'
  | 'preferences'
  | 'skills'
  | 'feelingStats'
  | 'relationshipProperties'
  | 'ageBrackets'
  | 'genders'
  | 'sexualAttractions'

const keyMap: Record<LibCollectionKey, CollectionKey> = {
  traits: 'traits',
  interests: 'interests',
  preferences: 'preferences',
  skills: 'skills',
  feelingStats: 'feelingStats',
  relationshipProperties: 'relationshipProperties',
  ageBrackets: 'ageBrackets',
  genders: 'genders',
  sexualAttractions: 'sexualAttractions',
}

const IDENTITY_KEYS = new Set<LibCollectionKey>([
  'ageBrackets',
  'genders',
  'sexualAttractions',
])

export function DefinitionLibraryPanel({
  collectionKey,
}: {
  collectionKey: LibCollectionKey
}) {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const patchProject = useProjectStore((s) => s.patchProject)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const storeKey = keyMap[collectionKey]
  const del = useDeleteWithDeps(storeKey)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const items = useMemo(() => {
    if (!project) return []
    return project[collectionKey].map((i) => ({
      ...i,
      name: i.name,
    }))
  }, [project, collectionKey])

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId),
    [items, selectedId],
  )

  const filterGroups = useMemo((): CollectionFilterGroup<(typeof items)[number]>[] => {
    if (!project || collectionKey !== 'interests') return []
    const tags = new Set<string>()
    for (const i of project.interests) {
      for (const t of i.tags) tags.add(t)
    }
    return [
      {
        id: 'tag',
        label: 'Tag',
        options: [
          { value: '', label: 'All' },
          ...[...tags].sort().map((t) => ({ value: t, label: t })),
        ],
        match: (item, v) =>
          !v || ((item as { tags?: string[] }).tags ?? []).includes(v),
      },
    ]
  }, [project, collectionKey])

  if (!project) return <p>Loading project…</p>

  function onAdd() {
    const item = createLibraryItem(collectionKey)
    addItem(storeKey, item as never)
    if (collectionKey === 'feelingStats') {
      const stat = item as {
        id: string
        kind: 'bipolar' | 'vital'
      }
      patchProject((p) => {
        for (const c of p.characters) {
          const emo = c.emotionalState as Record<string, number>
          if (!(stat.id in emo)) {
            emo[stat.id] = feelingStatDefaultValue(
              p.feelingStats.find((s) => s.id === stat.id)!,
            )
          }
        }
      })
    }
    if (collectionKey === 'relationshipProperties') {
      const prop = item as { id: string; defaultValue?: number }
      patchProject((p) => {
        const def = relationshipPropertyDefaultValue(
          p.relationshipProperties.find((x) => x.id === prop.id)!,
        )
        p.settings.relationshipDefaults[prop.id] = def
        for (const r of p.relationships) {
          const row = r as Record<string, number>
          if (!(prop.id in row)) row[prop.id] = def
        }
      })
    }
    setSelectedId(item.id)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
        <CollectionView
          title={collectionKey}
          items={items}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onAdd={onAdd}
          onDuplicate={(id) =>
            duplicateItem(storeKey, id, (item) => {
              const base = item as { name: string }
              return {
                ...item,
                id: newId(collectionKey.slice(0, 4)),
                name: `${base.name} (copy)`,
              }
            })
          }
          onToggle={(id) => {
            const item = items.find((i) => i.id === id)
            if (item && 'enabled' in item)
              updateItem(storeKey, id, {
                enabled: !(item as { enabled?: boolean }).enabled,
              } as never)
          }}
          onDelete={(id) => {
            if (collectionKey === 'feelingStats' && isBuiltinFeelingStatId(id)) {
              return
            }
            if (
              collectionKey === 'relationshipProperties' &&
              isBuiltinRelationshipPropertyId(id)
            ) {
              return
            }
            const item = items.find((i) => i.id === id)
            del.requestDelete(id, item?.name ?? id)
            if (selectedId === id) setSelectedId(null)
          }}
          onReorder={(ids) => reorderItems(storeKey, ids)}
          filterGroups={filterGroups}
          getSearchText={(item) =>
            [
              item.name,
              item.id,
              (item as { description?: string }).description,
              (item as { tags?: string[] }).tags?.join(' '),
              (item as { conversationTag?: string }).conversationTag,
            ]
              .filter(Boolean)
              .join(' ')
          }
          emptyHint="No definitions yet. Add traits, interests, and other building blocks."
          renderSubtitle={(i) => {
            if (
              collectionKey === 'feelingStats' ||
              collectionKey === 'relationshipProperties'
            ) {
              const k = (i as { kind?: string }).kind
              if (k === 'bipolar') return 'Bipolar −100…100'
              if (k === 'vital') return 'Vital 0…100'
            }
            if ('enabled' in i && i.enabled === false) return 'Disabled'
            const tag = (i as { conversationTag?: string }).conversationTag
            if (tag) return tag
            return undefined
          }}
          detail={
            selected ? (
              <DefinitionForm
                collectionKey={collectionKey}
                project={project}
                item={selected}
                onChange={(patch) =>
                  updateItem(storeKey, selected.id, patch as never)
                }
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
    </div>
  )
}

function DefinitionForm({
  collectionKey,
  project,
  item,
  onChange,
}: {
  collectionKey: LibCollectionKey
  project: Project
  item: Record<string, unknown>
  onChange: (p: Record<string, unknown>) => void
}) {
  const patchProject = useProjectStore((s) => s.patchProject)
  const genderPickerOptions = project.genders
    .filter((g) => g.enabled !== false)
    .map((g) => ({ value: g.id, label: g.name }))
  const tagSuggestions = useMemo(
    () => collectProjectTagSuggestions(project),
    [project],
  )
  return (
    <div className="space-y-3 max-w-lg">
      <div>
        <Label>Name</Label>
        <Input
          value={String(item.name ?? '')}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      {'description' in item && (
        <div>
          <Label>Description</Label>
          <TextArea
            rows={3}
            value={String(item.description ?? '')}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </div>
      )}
      {collectionKey === 'feelingStats' && (
        <>
          <p className="text-xs text-muted-foreground">
            Each feeling is a numeric stat on characters, usable in conditions
            (Speaker/Listener checks), interaction effects, and simulation
            visuals. Built-in stats cannot be deleted.
          </p>
          <div>
            <Label>Field key</Label>
            <Input
              value={String(item.id ?? '')}
              disabled={isBuiltinFeelingStatId(String(item.id ?? ''))}
              onChange={(e) =>
                onChange({ id: e.target.value.replace(/\s+/g, '_') })
              }
            />
          </div>
          <div>
            <Label>Scale</Label>
            <CompactSelect
              className="w-full"
              value={String(item.kind ?? 'bipolar')}
              options={[
                { value: 'bipolar', label: 'Bipolar (−100…100)' },
                { value: 'vital', label: 'Vital (0…100)' },
              ]}
              onChange={(v) => onChange({ kind: v })}
            />
          </div>
          {item.kind === 'bipolar' ? (
            <>
              <div>
                <Label>Positive pole label</Label>
                <Input
                  value={String(item.positiveLabel ?? '')}
                  onChange={(e) => onChange({ positiveLabel: e.target.value })}
                />
              </div>
              <div>
                <Label>Negative pole label</Label>
                <Input
                  value={String(item.negativeLabel ?? '')}
                  onChange={(e) => onChange({ negativeLabel: e.target.value })}
                />
              </div>
            </>
          ) : null}
        </>
      )}
      {collectionKey === 'relationshipProperties' && (
        <>
          <p className="text-xs text-muted-foreground">
            Directed relationship stats (A→B vs B→A). Use in conditions, interaction
            effects on relationship_ab/ba, and the Relationships editor.
            Built-ins cannot be deleted.
          </p>
          <div>
            <Label>Field key</Label>
            <Input
              value={String(item.id ?? '')}
              disabled={isBuiltinRelationshipPropertyId(String(item.id ?? ''))}
              onChange={(e) =>
                onChange({ id: e.target.value.replace(/\s+/g, '_') })
              }
            />
          </div>
          <div>
            <Label>Scale</Label>
            <CompactSelect
              className="w-full"
              value={String(item.kind ?? 'vital')}
              options={[
                { value: 'bipolar', label: 'Bipolar (−100…100)' },
                { value: 'vital', label: 'Vital (0…100)' },
              ]}
              onChange={(v) => onChange({ kind: v })}
            />
          </div>
          <div>
            <Label>Default for new pairs</Label>
            <Input
              type="number"
              value={Number((item as { defaultValue?: number }).defaultValue ?? 0)}
              onChange={(e) => {
                const n = Number(e.target.value)
                onChange({ defaultValue: n })
                patchProject((p) => {
                  const id = String(item.id ?? '')
                  if (id) p.settings.relationshipDefaults[id] = n
                })
              }}
            />
          </div>
          {item.kind === 'bipolar' ? (
            <>
              <div>
                <Label>Positive pole label</Label>
                <Input
                  value={String(item.positiveLabel ?? '')}
                  onChange={(e) => onChange({ positiveLabel: e.target.value })}
                />
              </div>
              <div>
                <Label>Negative pole label</Label>
                <Input
                  value={String(item.negativeLabel ?? '')}
                  onChange={(e) => onChange({ negativeLabel: e.target.value })}
                />
              </div>
            </>
          ) : null}
        </>
      )}
      {collectionKey === 'skills' && (
        <>
          <p className="text-xs text-muted-foreground">
            Skill levels (0–5 on characters) feed the relevant-skill score
            bucket when an interaction names{' '}
            <code className="text-[10px]">requiredSkillId</code> or when the
            skill&apos;s action tags match the interaction.
          </p>
          <div className="flex gap-3">
            <div className="flex-1">
              <Label>Scale min</Label>
              <Input
                type="number"
                min={0}
                max={10}
                value={Number(item.scaleMin ?? 0)}
                onChange={(e) => onChange({ scaleMin: Number(e.target.value) })}
              />
            </div>
            <div className="flex-1">
              <Label>Scale max</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={Number(item.scaleMax ?? 5)}
                onChange={(e) => onChange({ scaleMax: Number(e.target.value) })}
              />
            </div>
          </div>
        </>
      )}
      {collectionKey === 'traits' && (
        <div>
          <Label>Default strength (0–5)</Label>
          <Input
            type="number"
            min={0}
            max={5}
            value={Number(item.defaultStrength ?? 3)}
            onChange={(e) =>
              onChange({ defaultStrength: Number(e.target.value) })
            }
          />
        </div>
      )}
      {collectionKey === 'interests' && (
        <TagMultiSelect
          value={(item.tags as string[]) ?? []}
          suggestions={tagSuggestions}
          hint="Tap tags used elsewhere in the project, or add a new one."
          onChange={(tags) => onChange({ tags })}
        />
      )}
      {IDENTITY_KEYS.has(collectionKey) && (
        <>
          <div>
            <Label>Conversation tag</Label>
            <p className="mb-1 text-[11px] text-muted-foreground">
              Used on actions, conditions, and AI dialogue (
              <code className="text-[10px]">identityTag</code>).
            </p>
            <Input
              value={String(item.conversationTag ?? '')}
              onChange={(e) => onChange({ conversationTag: e.target.value })}
            />
          </div>
          {collectionKey === 'sexualAttractions' && (
            <div>
              <Label>Compatible genders</Label>
              <p className="mb-1 text-[11px] text-muted-foreground">
                Which gender options count as a match for this attraction in
                romantic scoring.
              </p>
              <ToggleChipGroup
                multiple
                options={genderPickerOptions}
                value={(item.compatibleGenderIds as string[]) ?? []}
                onChange={(next) =>
                  onChange({
                    compatibleGenderIds: (next ?? []) as string[],
                  })
                }
              />
            </div>
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground">ID: {String(item.id)}</p>
    </div>
  )
}