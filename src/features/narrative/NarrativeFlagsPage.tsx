import { useState } from 'react'
import { CollectionView } from '../../components/CollectionView'
import { Label, TextArea } from '../../components/ui/Input'
import { SwitchRow } from '../../components/ui/switch-row'
import { newId } from '../../schema/ids'
import type { NarrativeFlagDefinition } from '../../schema/entities'
import { DependencyDialog } from '../../components/DependencyDialog'
import { useDeleteWithDeps } from '../../hooks/useDeleteWithDeps'
import { PageLayout } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'

export function NarrativeFlagsPage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const del = useDeleteWithDeps('narrativeFlags')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (!project) return null

  const items = project.narrativeFlags.map((f) => ({
    id: f.id,
    name: f.name,
    enabled: f.enabled,
    sortOrder: f.sortOrder,
  }))
  const selected = project.narrativeFlags.find((f) => f.id === selectedId)

  return (
    <PageLayout>
      <h2 className="mb-1 shrink-0 text-lg font-semibold">Narrative flags</h2>
      <p className="mb-4 shrink-0 text-sm text-muted-foreground">
        Session and relationship flags for conversation threads and unlock
        chains.
      </p>
      <CollectionView
        title="Flags"
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={() => {
          const f: NarrativeFlagDefinition = {
            id: newId('nflag'),
            name: 'New flag',
            description: '',
            enabled: true,
            sortOrder: project.narrativeFlags.length,
          }
          addItem('narrativeFlags', f)
          setSelectedId(f.id)
        }}
        onDuplicate={(id) =>
          duplicateItem('narrativeFlags', id, (item) => ({
            ...item,
            id: newId('nflag'),
            name: `${item.name} (copy)`,
          }))
        }
        onToggle={(id) => {
          const f = project.narrativeFlags.find((x) => x.id === id)
          if (f) updateItem('narrativeFlags', id, { enabled: !f.enabled })
        }}
        onDelete={(id) => {
          const f = project.narrativeFlags.find((x) => x.id === id)
          del.requestDelete(id, f?.name ?? id)
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => reorderItems('narrativeFlags', ids)}
        getSearchText={(f) =>
          [
            f.name,
            f.id,
            project.narrativeFlags.find((x) => x.id === f.id)?.description,
          ]
            .filter(Boolean)
            .join(' ')
        }
        emptyHint="Define flags used in interactions and rules."
        detail={
          selected ? (
            <div className="max-w-md space-y-3">
              <div>
                <Label>Name</Label>
                <input
                  className="w-full rounded border border-border bg-panel px-2 py-1.5 text-sm"
                  value={selected.name}
                  onChange={(e) =>
                    updateItem('narrativeFlags', selected.id, {
                      name: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>Description</Label>
                <TextArea
                  rows={3}
                  value={selected.description}
                  onChange={(e) =>
                    updateItem('narrativeFlags', selected.id, {
                      description: e.target.value,
                    })
                  }
                />
              </div>
              <SwitchRow
                label="Enabled"
                checked={selected.enabled}
                onCheckedChange={(checked) =>
                  updateItem('narrativeFlags', selected.id, { enabled: checked })
                }
              />
            </div>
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