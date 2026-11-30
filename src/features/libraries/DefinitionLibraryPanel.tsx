import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { DependencyDialog } from '../../components/DependencyDialog'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import type { CollectionKey } from '../../hooks/types'
import { useProjectStore } from '../../store/projectStore'
import { newId } from '../../schema/ids'
import { createLibraryItem } from './LibrariesPage'

type LibKey = 'traits' | 'interests' | 'preferences' | 'skills' | 'categories'

const keyMap: Record<LibKey, CollectionKey> = {
  traits: 'traits',
  interests: 'interests',
  preferences: 'preferences',
  skills: 'skills',
  categories: 'categories',
}

export function DefinitionLibraryPanel({
  collectionKey,
}: {
  collectionKey: LibKey
}) {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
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
    if (!project) return []
    const all = [{ value: '', label: 'All' }]
    const categoryGroup: CollectionFilterGroup<(typeof items)[number]> = {
      id: 'category',
      label: 'Category',
      options: [
        ...all,
        ...project.categories.map((c) => ({ value: c.id, label: c.name })),
        { value: '__none__', label: 'Uncategorized' },
      ],
      match: (item, v) => {
        const cat = (item as { categoryId?: string }).categoryId
        if (!v) return true
        if (v === '__none__') return !cat
        return cat === v
      },
    }

    if (collectionKey === 'interests') {
      const tags = new Set<string>()
      for (const i of project.interests) {
        for (const t of i.tags) tags.add(t)
      }
      return [
        {
          id: 'tag',
          label: 'Tag',
          options: [
            ...all,
            ...[...tags].sort().map((t) => ({ value: t, label: t })),
          ],
          match: (item, v) =>
            !v || ((item as { tags?: string[] }).tags ?? []).includes(v),
        },
        categoryGroup,
      ]
    }
    if (
      collectionKey === 'traits' ||
      collectionKey === 'skills' ||
      collectionKey === 'preferences'
    ) {
      return [categoryGroup]
    }
    return []
  }, [project, collectionKey])

  if (!project) return <p>Loading project…</p>

  function onAdd() {
    const item = createLibraryItem(collectionKey)
    addItem(storeKey, item as never)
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
            ]
              .filter(Boolean)
              .join(' ')
          }
          emptyHint="No definitions yet. Add traits, interests, and other building blocks."
          renderSubtitle={(i) => {
            if ('enabled' in i && i.enabled === false) return 'Disabled'
            const catId = (i as { categoryId?: string }).categoryId
            if (catId) {
              const cat = project.categories.find((c) => c.id === catId)
              if (cat) return cat.name
            }
            return undefined
          }}
          detail={
            selected ? (
              <DefinitionForm
                collectionKey={collectionKey}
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
  item,
  onChange,
}: {
  collectionKey: LibKey
  item: Record<string, unknown>
  onChange: (p: Record<string, unknown>) => void
}) {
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
        <div>
          <Label>Tags (comma-separated)</Label>
          <Input
            value={((item.tags as string[]) ?? []).join(', ')}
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
      )}
      <p className="text-xs text-muted-foreground">ID: {String(item.id)}</p>
    </div>
  )
}