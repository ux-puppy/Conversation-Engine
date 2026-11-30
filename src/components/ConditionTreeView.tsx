import { CaretDown, CaretRight } from '@phosphor-icons/react'
import { useState } from 'react'
import type { ConditionNode } from '../schema/conditions'
import type { Project } from '../schema/entities'
import { formatConditionLeaf } from '../lib/conditionTree'
import { cn } from '../lib/utils'

type Props = {
  node: ConditionNode
  project: Project
  depth?: number
  defaultExpanded?: boolean
}

export function ConditionTreeView({
  node,
  project,
  depth = 0,
  defaultExpanded = true,
}: Props) {
  if (node.type === 'leaf') {
    return (
      <div
        className="flex items-start gap-2 py-0.5 text-xs text-foreground/90"
        style={{ paddingLeft: depth * 14 }}
      >
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
        <span>{formatConditionLeaf(project, node)}</span>
      </div>
    )
  }

  return (
    <ConditionGroupView
      node={node}
      project={project}
      depth={depth}
      defaultExpanded={defaultExpanded}
    />
  )
}

function ConditionGroupView({
  node,
  project,
  depth,
  defaultExpanded,
}: {
  node: Extract<ConditionNode, { type: 'group' }>
  project: Project
  depth: number
  defaultExpanded: boolean
}) {
  const [open, setOpen] = useState(defaultExpanded)
  const childCount = node.children.length

  return (
    <div className="text-xs">
      <button
        type="button"
        className={cn(
          'flex w-full items-center gap-1.5 rounded-md py-1 text-left hover:bg-panel-elevated/80',
        )}
        style={{ paddingLeft: depth * 14 }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {childCount > 0 ? (
          open ? (
            <CaretDown size={12} weight="bold" className="shrink-0" />
          ) : (
            <CaretRight size={12} weight="bold" className="shrink-0" />
          )
        ) : (
          <span className="inline-block w-3 shrink-0" />
        )}
        <span
          className={cn(
            'rounded px-1.5 py-0.5 font-medium',
            node.op === 'AND'
              ? 'bg-panel-elevated text-foreground'
              : 'bg-panel-elevated text-foreground/90',
          )}
        >
          {node.op === 'AND' ? 'All of' : 'Any of'}
        </span>
        <span className="text-muted-foreground">
          {childCount === 0
            ? 'no conditions'
            : `${childCount} condition${childCount === 1 ? '' : 's'}`}
        </span>
      </button>
      {open &&
        node.children.map((child, i) => (
          <ConditionTreeView
            key={i}
            node={child}
            project={project}
            depth={depth + 1}
            defaultExpanded={depth < 2}
          />
        ))}
    </div>
  )
}