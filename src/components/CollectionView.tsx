import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMemo, useState } from 'react'
import { ItemContextMenu } from './ItemContextMenu'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { OverlayScrollArea } from './ui/overlay-scroll-area'
import { SwitchRow } from './ui/switch-row'
import { CompactSelect } from './ui/compact-select'
import { cn } from '../lib/utils'

export type CollectionItem = {
  id: string
  name: string
  enabled?: boolean
  sortOrder?: number
  subtitle?: string
}

export type CollectionFilterGroup<T extends CollectionItem> = {
  id: string
  label: string
  options: { value: string; label: string }[]
  match: (item: T, filterValue: string) => boolean
}

type Props<T extends CollectionItem> = {
  title: string
  items: T[]
  selectedId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onDuplicate: (id: string) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onReorder: (ids: string[]) => void
  renderSubtitle?: (item: T) => string | undefined
  getSearchText?: (item: T) => string
  filterGroups?: CollectionFilterGroup<T>[]
  emptyHint: string
  detail?: React.ReactNode
}

export function CollectionView<T extends CollectionItem>({
  title,
  items,
  selectedId,
  onSelect,
  onAdd,
  onDuplicate,
  onToggle,
  onDelete,
  onReorder,
  renderSubtitle,
  getSearchText,
  filterGroups,
  emptyHint,
  detail,
}: Props<T>) {
  const [query, setQuery] = useState('')
  const [showDisabled, setShowDisabled] = useState(true)
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const defaultSearch = (item: T) =>
      [
        item.name,
        item.id,
        item.subtitle,
        renderSubtitle?.(item),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

    return [...items]
      .filter((i) => {
        if (!showDisabled && i.enabled === false) return false
        for (const group of filterGroups ?? []) {
          const v = filterValues[group.id] ?? ''
          if (v && !group.match(i, v)) return false
        }
        if (!q) return true
        const haystack = getSearchText ? getSearchText(i).toLowerCase() : defaultSearch(i)
        return haystack.includes(q)
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [items, query, showDisabled, filterGroups, filterValues, getSearchText, renderSubtitle])

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const ids = filtered.map((i) => i.id)
    const oldIndex = ids.indexOf(String(active.id))
    const newIndex = ids.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    const next = [...ids]
    const [removed] = next.splice(oldIndex, 1)
    next.splice(newIndex, 0, removed)
    onReorder(next)
  }

  function moveByKeyboard(id: string, dir: -1 | 1) {
    const ids = filtered.map((i) => i.id)
    const idx = ids.indexOf(id)
    const next = idx + dir
    if (next < 0 || next >= ids.length) return
    const copy = [...ids]
    const [removed] = copy.splice(idx, 1)
    copy.splice(next, 0, removed)
    onReorder(copy)
  }

  return (
    <div className="flex min-h-0 flex-1 gap-4">
      <div className="flex w-80 shrink-0 flex-col rounded-lg border border-border bg-panel">
        <div className="border-b border-border p-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{title}</h2>
            <Button size="sm" onClick={onAdd}>
              Add
            </Button>
          </div>
          <Input
            placeholder="Search name, id, details…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search collection"
          />
          {filterGroups && filterGroups.length > 0 && (
            <div className="mt-2 space-y-2">
              {filterGroups.map((group) => (
                <div key={group.id}>
                  <label className="mb-0.5 block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </label>
                  <CompactSelect
                    className="w-full"
                    value={filterValues[group.id] ?? ''}
                    options={group.options}
                    onChange={(v) =>
                      setFilterValues((prev) => ({ ...prev, [group.id]: v }))
                    }
                  />
                </div>
              ))}
            </div>
          )}
          <SwitchRow
            className="mt-2"
            compact
            label="Show disabled"
            checked={showDisabled}
            onCheckedChange={setShowDisabled}
          />
        </div>
        <OverlayScrollArea className="min-h-0 flex-1" viewportClassName="p-2">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              {items.length === 0
                ? emptyHint
                : 'No items match your search or filters.'}
            </p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={filtered.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                {filtered.map((item) => (
                  <SortableRow
                    key={item.id}
                    item={item}
                    selected={selectedId === item.id}
                    subtitle={renderSubtitle?.(item)}
                    onSelect={() => onSelect(item.id)}
                    onDuplicate={() => onDuplicate(item.id)}
                    onToggle={() => onToggle(item.id)}
                    onDelete={() => onDelete(item.id)}
                    onMoveUp={() => moveByKeyboard(item.id, -1)}
                    onMoveDown={() => moveByKeyboard(item.id, 1)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </OverlayScrollArea>
      </div>
      <OverlayScrollArea
        className="min-h-0 min-w-0 flex-1 rounded-lg border border-border bg-panel"
        viewportClassName="p-4"
      >
        {detail ?? (
          <p className="text-sm text-muted-foreground">
            Select an item to edit, or add a new one.
          </p>
        )}
      </OverlayScrollArea>
    </div>
  )
}

function SortableRow({
  item,
  selected,
  subtitle,
  onSelect,
  onDuplicate,
  onToggle,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  item: CollectionItem
  selected: boolean
  subtitle?: string
  onSelect: () => void
  onDuplicate: () => void
  onToggle: () => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <ItemContextMenu
      label={item.name}
      items={[
        { id: 'select', label: 'Select', onSelect },
        { id: 'dup', label: 'Duplicate', onSelect: onDuplicate },
        {
          id: 'toggle',
          label: item.enabled === false ? 'Enable' : 'Disable',
          onSelect: onToggle,
        },
        { id: 'up', label: 'Move up', onSelect: onMoveUp },
        { id: 'down', label: 'Move down', onSelect: onMoveDown },
        {
          id: 'del',
          label: 'Delete…',
          variant: 'danger',
          separatorBefore: true,
          onSelect: onDelete,
        },
      ]}
    >
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          'mb-1 rounded-md border px-2 py-2',
          selected
            ? 'border-foreground/30 bg-panel-elevated'
            : 'border-transparent hover:bg-panel-elevated/50',
          item.enabled === false && 'opacity-50',
        )}
      >
        <button
          type="button"
          className="w-full text-left"
          onClick={onSelect}
        >
          <span className="text-sm font-medium">{item.name}</span>
          {subtitle && (
            <span className="block text-xs text-muted-foreground">{subtitle}</span>
          )}
          {item.enabled === false && (
            <span className="text-xs text-ce-warning">Disabled</span>
          )}
        </button>
        <div className="mt-1 flex flex-wrap gap-1">
          <button
            type="button"
            className="cursor-grab text-xs text-muted-foreground"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
          >
            ⠿
          </button>
          <Button size="sm" variant="ghost" onClick={onMoveUp}>
            ↑
          </Button>
          <Button size="sm" variant="ghost" onClick={onMoveDown}>
            ↓
          </Button>
          <Button size="sm" variant="ghost" onClick={onDuplicate}>
            Dup
          </Button>
          <Button size="sm" variant="ghost" onClick={onToggle}>
            {item.enabled === false ? 'Enable' : 'Disable'}
          </Button>
          <Button size="sm" variant="danger" onClick={onDelete}>
            Del
          </Button>
        </div>
      </div>
    </ItemContextMenu>
  )
}