import { useMemo, useState } from 'react'
import type { CollectionKey } from './types'
import { findDependents } from '../validation/references'
import { useProjectStore } from '../store/projectStore'

export function useDeleteWithDeps(key: CollectionKey) {
  const removeItem = useProjectStore((s) => s.removeItem)
  const project = useProjectStore((s) => s.project)
  const [pending, setPending] = useState<{
    id: string
    name: string
  } | null>(null)
  const dependents = useMemo(
    () => (pending && project ? findDependents(project, pending.id) : []),
    [pending, project],
  )

  function requestDelete(id: string, name: string) {
    const project = useProjectStore.getState().project
    if (!project) return
    const deps = useProjectStore.getState().getDependents(id)
    if (deps.length === 0) {
      removeItem(key, id)
      return
    }
    setPending({ id, name })
  }

  function cancel() {
    setPending(null)
  }

  function removeAssignments() {
    if (!pending) return
    removeItem(key, pending.id, 'remove-assignments')
    setPending(null)
  }

  function replaceWith(replaceId: string) {
    if (!pending) return
    removeItem(key, pending.id, 'cancel', replaceId)
    setPending(null)
  }

  return {
    pending,
    dependents,
    requestDelete,
    cancel,
    removeAssignments,
    replaceWith,
  }
}