import { CaretDown, CaretRight, Plus } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import {
  buildDialogueBranchGroups,
  findCoverageGaps,
  type DialogueBranchGroup,
  type DialogueBranchLeaf,
  type DialogueBranchReactionNode,
  type DialogueBranchTierNode,
} from '../../dialogue/branchModel'
import type { DialogueTemplate, OutcomeTier, Project } from '../../schema/entities'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'

function tierLabel(tier: DialogueBranchTierNode['tier']): string {
  if (tier === 'any') return 'Any execution tier'
  return `Tier · ${tier.replace(/_/g, ' ')}`
}

function reactionLabel(reaction: string): string {
  if (reaction === 'any') return 'Any reaction'
  return `Reaction · ${reaction}`
}

export function DialogueBranchView({
  project,
  selectedId,
  onSelect,
  onAddVariant,
}: {
  project: Project
  selectedId: string | null
  onSelect: (id: string) => void
  onAddVariant: (ctx: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    outcomeTier?: DialogueTemplate['outcomeTier']
    branchSlotId: string
  }) => void
}) {
  const groups = useMemo(
    () => buildDialogueBranchGroups(project),
    [project],
  )
  const gaps = useMemo(() => findCoverageGaps(project), [project])
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set())
  const [openTiers, setOpenTiers] = useState<Set<string>>(() => new Set())
  const [openReactions, setOpenReactions] = useState<Set<string>>(() => new Set())
  const [openBranches, setOpenBranches] = useState<Set<string>>(() => new Set())

  const toggle = (
    set: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
  ) => {
    set((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-3">
      {gaps.length > 0 && (
        <p className="rounded-lg border border-ce-warning/30 bg-ce-warning/10 px-3 py-2 text-xs text-foreground/80">
          <span className="font-medium text-ce-warning">
            {gaps.length} coverage gap{gaps.length === 1 ? '' : 's'}
          </span>
          {' — '}
          Use &quot;Fill coverage gaps&quot; or &quot;Populate deep branches&quot;.
        </p>
      )}
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No dialogue branches yet. Populate the library or add templates.
        </p>
      ) : null}
      {groups.map((group) => (
        <GroupSection
          key={group.id}
          group={group}
          open={openGroups.has(group.id)}
          onToggle={() => toggle(setOpenGroups, group.id)}
          openTiers={openTiers}
          openReactions={openReactions}
          openBranches={openBranches}
          onToggleTier={(id) => toggle(setOpenTiers, id)}
          onToggleReaction={(id) => toggle(setOpenReactions, id)}
          onToggleBranch={(id) => toggle(setOpenBranches, id)}
          selectedId={selectedId}
          onSelect={onSelect}
          onAddVariant={onAddVariant}
        />
      ))}
    </div>
  )
}

function GroupSection({
  group,
  open,
  onToggle,
  openTiers,
  openReactions,
  openBranches,
  onToggleTier,
  onToggleReaction,
  onToggleBranch,
  selectedId,
  onSelect,
  onAddVariant,
}: {
  group: DialogueBranchGroup
  open: boolean
  onToggle: () => void
  openTiers: Set<string>
  openReactions: Set<string>
  openBranches: Set<string>
  onToggleTier: (id: string) => void
  onToggleReaction: (id: string) => void
  onToggleBranch: (id: string) => void
  selectedId: string | null
  onSelect: (id: string) => void
  onAddVariant: (ctx: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    outcomeTier?: OutcomeTier
    branchSlotId: string
  }) => void
}) {
  const variantCount = group.slots.reduce(
    (n, s) => n + s.variants.length,
    0,
  )
  return (
    <section className="rounded-lg border border-border bg-panel-elevated">
      <button
        type="button"
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-panel-elevated/40"
        onClick={onToggle}
      >
        {open ? (
          <CaretDown className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <CaretRight className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate">{group.title}</span>
        <span className="shrink-0 text-xs font-normal text-foreground/50">
          {group.tree.length} tiers · {variantCount} lines
        </span>
      </button>
      {open ? (
        <div className="space-y-2 border-t border-border px-3 py-2">
          {group.tree.map((tierNode) => {
            const tierKey = `${group.id}:tier:${tierNode.tier}`
            return (
              <TierSection
                key={tierKey}
                tierNode={tierNode}
                group={group}
                tierKey={tierKey}
                open={openTiers.has(tierKey)}
                onToggle={() => onToggleTier(tierKey)}
                openReactions={openReactions}
                openBranches={openBranches}
                onToggleReaction={onToggleReaction}
                onToggleBranch={onToggleBranch}
                selectedId={selectedId}
                onSelect={onSelect}
                onAddVariant={onAddVariant}
              />
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

function TierSection({
  tierNode,
  group,
  tierKey,
  open,
  onToggle,
  openReactions,
  openBranches,
  onToggleReaction,
  onToggleBranch,
  selectedId,
  onSelect,
  onAddVariant,
}: {
  tierNode: DialogueBranchTierNode
  group: DialogueBranchGroup
  tierKey: string
  open: boolean
  onToggle: () => void
  openReactions: Set<string>
  openBranches: Set<string>
  onToggleReaction: (id: string) => void
  onToggleBranch: (id: string) => void
  selectedId: string | null
  onSelect: (id: string) => void
  onAddVariant: (ctx: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    outcomeTier?: OutcomeTier
    branchSlotId: string
  }) => void
}) {
  const lineCount = tierNode.reactions.reduce(
    (n, r) => n + r.branches.reduce((m, b) => m + b.variants.length, 0),
    0,
  )
  return (
    <div className="ml-1 border-l border-border/60 pl-2">
      <button
        type="button"
        className="flex w-full items-center gap-2 py-1.5 text-left text-xs font-medium text-foreground/85"
        onClick={onToggle}
      >
        {open ? (
          <CaretDown className="size-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <CaretRight className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span>{tierLabel(tierNode.tier)}</span>
        <span className="text-foreground/45">({lineCount})</span>
      </button>
      {open
        ? tierNode.reactions.map((reactionNode) => {
            const reactKey = `${tierKey}:rx:${reactionNode.reaction}`
            return (
              <ReactionSection
                key={reactKey}
                reactionNode={reactionNode}
                group={group}
                tierNode={tierNode}
                reactKey={reactKey}
                open={openReactions.has(reactKey)}
                onToggle={() => onToggleReaction(reactKey)}
                openBranches={openBranches}
                onToggleBranch={onToggleBranch}
                selectedId={selectedId}
                onSelect={onSelect}
                onAddVariant={onAddVariant}
              />
            )
          })
        : null}
    </div>
  )
}

function ReactionSection({
  reactionNode,
  group,
  tierNode,
  reactKey,
  open,
  onToggle,
  openBranches,
  onToggleBranch,
  selectedId,
  onSelect,
  onAddVariant,
}: {
  reactionNode: DialogueBranchReactionNode
  group: DialogueBranchGroup
  tierNode: DialogueBranchTierNode
  reactKey: string
  open: boolean
  onToggle: () => void
  openBranches: Set<string>
  onToggleBranch: (id: string) => void
  selectedId: string | null
  onSelect: (id: string) => void
  onAddVariant: (ctx: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    outcomeTier?: OutcomeTier
    branchSlotId: string
  }) => void
}) {
  return (
    <div className="ml-2 border-l border-border/40 pl-2">
      <button
        type="button"
        className="flex w-full items-center gap-2 py-1 text-left text-[11px] font-medium uppercase tracking-wide text-foreground/60"
        onClick={onToggle}
      >
        {open ? (
          <CaretDown className="size-3 shrink-0" />
        ) : (
          <CaretRight className="size-3 shrink-0" />
        )}
        <span>{reactionLabel(reactionNode.reaction)}</span>
        <span className="normal-case tracking-normal text-foreground/45">
          · {reactionNode.branches.length} branch
          {reactionNode.branches.length === 1 ? '' : 'es'}
        </span>
      </button>
      {open
        ? reactionNode.branches.map((leaf) => {
            const branchKey = `${reactKey}:${leaf.slotId}`
            return (
              <BranchSection
                key={branchKey}
                leaf={leaf}
                group={group}
                tier={tierNode.tier === 'any' ? undefined : tierNode.tier}
                branchKey={branchKey}
                open={openBranches.has(branchKey)}
                onToggle={() => onToggleBranch(branchKey)}
                selectedId={selectedId}
                onSelect={onSelect}
                onAddVariant={onAddVariant}
              />
            )
          })
        : null}
    </div>
  )
}

function BranchSection({
  leaf,
  group,
  tier,
  open,
  onToggle,
  selectedId,
  onSelect,
  onAddVariant,
}: {
  leaf: DialogueBranchLeaf
  group: DialogueBranchGroup
  tier?: OutcomeTier
  branchKey?: string
  open: boolean
  onToggle: () => void
  selectedId: string | null
  onSelect: (id: string) => void
  onAddVariant: (ctx: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    outcomeTier?: OutcomeTier
    branchSlotId: string
  }) => void
}) {
  const slot = group.slots.find((s) => s.slotId === leaf.slotId)
  return (
    <div className="ml-2 mb-1 border-l border-border/30 pl-2">
      <div className="flex items-center justify-between gap-2 py-1">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          onClick={onToggle}
        >
          {open ? (
            <CaretDown className="size-3 shrink-0 text-muted-foreground" />
          ) : (
            <CaretRight className="size-3 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate text-xs font-medium text-foreground/75">
            {leaf.label}
          </span>
          <span className="shrink-0 text-[10px] text-foreground/45">
            {leaf.variants.length} variant{leaf.variants.length === 1 ? '' : 's'}
          </span>
        </button>
        <Button
          type="button"
          variant="ghost"
          className="h-7 gap-1 px-2 text-xs"
          onClick={() =>
            onAddVariant({
              role: group.role,
              actionId:
                group.role === 'perform'
                  ? group.triggerActionId ?? slot?.actionId
                  : leaf.speakerActionId ?? slot?.speakerActionId,
              respondsToActionId:
                group.role === 'respond'
                  ? group.triggerActionId ?? slot?.respondsToActionId
                  : undefined,
              outcomeTier: tier,
              branchSlotId: leaf.slotId,
            })
          }
        >
          <Plus className="size-3.5" />
          Variant
        </Button>
      </div>
      {open ? (
        <ul className="mb-1.5 space-y-1">
          {leaf.variants.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                className={cn(
                  'w-full rounded-md border px-2 py-1.5 text-left transition-colors',
                  'outline-none focus-visible:ring-1 focus-visible:ring-foreground/25',
                  selectedId === v.id
                    ? 'border-foreground/25 bg-panel-elevated'
                    : 'border-transparent hover:border-border/60 hover:bg-panel-elevated/40',
                  !v.enabled && 'opacity-55',
                )}
                onClick={() => onSelect(v.id)}
              >
                {v.variantLabel ? (
                  <span className="mb-0.5 block text-[11px] font-medium text-foreground/60">
                    {v.variantLabel}
                  </span>
                ) : null}
                <span className="block text-sm leading-snug text-foreground/85">
                  {v.text.slice(0, 72)}
                  {v.text.length > 72 ? '…' : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
