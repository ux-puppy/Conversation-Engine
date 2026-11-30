import * as Dialog from '@radix-ui/react-dialog'
import type { Dependent } from '../validation/references'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { useState } from 'react'

type Props = {
  open: boolean
  itemName: string
  dependents: Dependent[]
  onCancel: () => void
  onRemoveAssignments: () => void
  onReplace: (replaceId: string) => void
}

export function DependencyDialog({
  open,
  itemName,
  dependents,
  onCancel,
  onRemoveAssignments,
  onReplace,
}: Props) {
  const [replaceId, setReplaceId] = useState('')
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60" />
        <Dialog.Content className="euclid-native-scroll fixed left-1/2 top-1/2 max-h-[85vh] w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-popover p-4 shadow-xl">
          <Dialog.Title className="text-base font-semibold">
            Delete “{itemName}”?
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-muted-foreground">
            {dependents.length} reference(s) depend on this definition.
          </Dialog.Description>
          <ul className="euclid-native-scroll mt-3 max-h-40 overflow-y-auto text-xs">
            {dependents.map((d, i) => (
              <li key={i} className="border-b border-border py-1">
                {d.entityType}: <strong>{d.entityName}</strong> ({d.field})
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2">
            <label className="text-xs text-muted-foreground">
              Replace with ID (another definition of same type)
            </label>
            <Input
              value={replaceId}
              onChange={(e) => setReplaceId(e.target.value)}
              placeholder="definition_id"
            />
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={onRemoveAssignments}>
              Remove assignments
            </Button>
            <Button
              variant="danger"
              disabled={!replaceId.trim()}
              onClick={() => onReplace(replaceId.trim())}
            >
              Replace & delete
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}