import { CaretDown, CaretRight } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConditionTreeView } from '../../components/ConditionTreeView'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { conditionIsEmpty } from '../../lib/conditionTree'
import { tierLabel } from '../../lib/utils'
import type { ConditionNode } from '../../schema/conditions'
import type { DialogueTemplate, OutcomeTier, Project } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { cn } from '../../lib/utils'

type ViewFilter =
  | 'all'
  | 'interactions'
  | 'rules'
  | 'dialogue'
  | 'sessions'

export function BranchingPage() {
  const project = useProjectStore((s) => s.project)
  const [view, setView] = useState<ViewFilter>('all')

  if (!project) return null

  const show = (section: Exclude<ViewFilter, 'all'>) =>
    view === 'all' || view === section

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Logic tree</h2>
          <p className="text-xs text-muted-foreground">
            Eligibility conditions, rule branches, dialogue routing, and
            conversation history in one place.
          </p>
        </div>
        <div className="w-full max-w-2xl">
          <SegmentedControl
            options={[
              { value: 'all', label: 'All' },
              { value: 'interactions', label: 'Interactions' },
              { value: 'rules', label: 'Rules' },
              { value: 'dialogue', label: 'Dialogue' },
              { value: 'sessions', label: 'Sessions' },
            ]}
            value={view}
            onChange={(v) => setView(v as ViewFilter)}
            fullWidth
            compact
          />
        </div>
      </div>

      <OverlayScrollArea className="min-h-0 flex-1 rounded-lg border border-border bg-panel">
        <div className="space-y-6 p-4">
          {show('interactions') && (
            <Section
              title="Interaction eligibility"
              hint="IF trees gating each action"
              editTo="/interactions"
            >
              {project.actions.length === 0 ? (
                <EmptyHint>No interactions defined.</EmptyHint>
              ) : (
                project.actions.map((a) => (
                  <EntityBranch
                    key={a.id}
                    title={a.name}
                    meta={
                      <>
                        {!a.enabled && (
                          <Badge muted>disabled</Badge>
                        )}
                        {a.endsConversation && (
                          <Badge>ends conversation</Badge>
                        )}
                        {conditionIsEmpty(a.eligibility) ? (
                          <Badge muted>always eligible</Badge>
                        ) : null}
                      </>
                    }
                  >
                    <ConditionTreeView
                      node={a.eligibility}
                      project={project}
                    />
                  </EntityBranch>
                ))
              )}
            </Section>
          )}

          {show('rules') && (
            <Section
              title="Conversation rules"
              hint="WHEN conditions and THEN outcomes"
              editTo="/rules"
            >
              {project.rules.length === 0 ? (
                <EmptyHint>No rules defined.</EmptyHint>
              ) : (
                project.rules.map((r) => (
                  <EntityBranch
                    key={r.id}
                    title={r.name}
                    meta={
                      <>
                        <Badge>{r.scope}</Badge>
                        <span className="text-muted-foreground">
                          priority {r.priority}
                        </span>
                        {!r.enabled && <Badge muted>disabled</Badge>}
                      </>
                    }
                  >
                    <ConditionTreeView node={r.conditions} project={project} />
                    {(r.scoreModifiers.length > 0 || r.effects.length > 0) && (
                      <div className="mt-2 border-l border-border pl-3">
                        <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Then
                        </p>
                        {r.scoreModifiers.map((m, i) => (
                          <div
                            key={i}
                            className="font-mono text-xs text-foreground/85"
                          >
                            score {m.component}{' '}
                            {m.amount >= 0 ? `+${m.amount}` : m.amount}
                          </div>
                        ))}
                        {r.effects.map((e, i) => (
                          <div
                            key={i}
                            className="font-mono text-xs text-foreground/85"
                          >
                            {e.who}.{e.field}{' '}
                            {e.delta >= 0 ? `+${e.delta}` : e.delta}
                          </div>
                        ))}
                      </div>
                    )}
                    {r.memoryCapture && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Memory: {r.memoryCapture.eventType} · importance{' '}
                        {r.memoryCapture.importance}
                      </div>
                    )}
                  </EntityBranch>
                ))
              )}
            </Section>
          )}

          {show('dialogue') && (
            <Section
              title="Dialogue routing"
              hint="Templates grouped by action and outcome"
              editTo="/dialogue"
            >
              <DialogueRoutingTree
                project={project}
                templates={project.dialogueTemplates}
              />
            </Section>
          )}

          {show('sessions') && (
            <Section
              title="Conversation sessions"
              hint="Recorded turn-by-turn branches"
              editTo="/simulation"
            >
              <SessionTree project={project} />
            </Section>
          )}
          {(view === 'all' || view === 'interactions') && (
            <Section
              title="Narrative arc"
              hint="Flags set by content vs required by gates"
              editTo="/narrative-flags"
            >
              <NarrativeArcView project={project} />
            </Section>
          )}
        </div>
      </OverlayScrollArea>
    </div>
  )
}

function Section({
  title,
  hint,
  editTo,
  children,
}: {
  title: string
  hint: string
  editTo: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <Link
          to={editTo}
          className="text-xs text-foreground/80 underline-offset-2 hover:underline"
        >
          Open editor
        </Link>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function EntityBranch({
  title,
  meta,
  children,
}: {
  title: string
  meta?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="rounded-lg border border-border bg-editor-shell/40">
      <button
        type="button"
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? (
          <CaretDown size={14} weight="bold" className="shrink-0" />
        ) : (
          <CaretRight size={14} weight="bold" className="shrink-0" />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {title}
        </span>
        <span className="flex shrink-0 flex-wrap items-center gap-1.5 text-[10px]">
          {meta}
        </span>
      </button>
      {open && <div className="border-t border-border px-3 py-2">{children}</div>}
    </div>
  )
}

function Badge({
  children,
  muted,
}: {
  children: React.ReactNode
  muted?: boolean
}) {
  return (
    <span
      className={cn(
        'rounded px-1.5 py-0.5',
        muted
          ? 'bg-panel text-muted-foreground'
          : 'bg-panel-elevated text-foreground/90',
      )}
    >
      {children}
    </span>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-muted-foreground">{children}</p>
  )
}

function DialogueRoutingTree({
  project,
  templates,
}: {
  project: Project
  templates: DialogueTemplate[]
}) {
  const tree = useMemo(() => buildDialogueTree(project, templates), [
    project,
    templates,
  ])

  if (templates.length === 0) {
    return <EmptyHint>No dialogue templates.</EmptyHint>
  }

  return (
    <div className="space-y-2">
      {tree.map((actionGroup) => (
        <EntityBranch
          key={actionGroup.key}
          title={actionGroup.label}
          meta={
            <span className="text-muted-foreground">
              {actionGroup.tiers.reduce((n, t) => n + t.items.length, 0)} line
              {actionGroup.tiers.reduce((n, t) => n + t.items.length, 0) === 1
                ? ''
                : 's'}
            </span>
          }
        >
          {actionGroup.tiers.map((tierGroup) => (
            <ScanBranch
              key={tierGroup.key}
              label={tierGroup.label}
              defaultOpen={tierGroup.items.length <= 6}
            >
              <ul className="space-y-1 pl-1">
                {tierGroup.items.map((t) => (
                  <li
                    key={t.id}
                    className={cn(
                      'rounded-md px-2 py-1 text-xs',
                      !t.enabled && 'opacity-50',
                      t.isFallback && 'border border-dashed border-border',
                    )}
                  >
                    <span className="text-muted-foreground">
                      {t.isFallback ? 'fallback · ' : ''}
                    </span>
                    {t.text.slice(0, 120)}
                    {t.text.length > 120 ? '…' : ''}
                  </li>
                ))}
              </ul>
            </ScanBranch>
          ))}
        </EntityBranch>
      ))}
    </div>
  )
}

function ScanBranch({
  label,
  children,
  defaultOpen,
}: {
  label: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen ?? true)
  return (
    <div className="mb-2">
      <button
        type="button"
        className="mb-1 flex items-center gap-1 text-xs font-medium text-foreground/90"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <CaretDown size={12} weight="bold" />
        ) : (
          <CaretRight size={12} weight="bold" />
        )}
        {label}
      </button>
      {open && <div className="ml-4">{children}</div>}
    </div>
  )
}

function NarrativeArcView({ project }: { project: Project }) {
  const setBy = useMemo(() => {
    const map = new Map<string, { type: string; id: string; name: string }[]>()
    const add = (flagId: string, ref: { type: string; id: string; name: string }) => {
      const list = map.get(flagId) ?? []
      list.push(ref)
      map.set(flagId, list)
    }
    for (const a of project.actions) {
      const n = a.narrative
      for (const fid of [
        ...(n?.addSessionFlags ?? []),
        ...(n?.addRelationshipFlags ?? []),
      ])
        add(fid, { type: 'action', id: a.id, name: a.name })
    }
    for (const r of project.rules) {
      const n = r.narrativeEffects
      for (const fid of [
        ...(n?.addSessionFlags ?? []),
        ...(n?.addRelationshipFlags ?? []),
      ])
        add(fid, { type: 'rule', id: r.id, name: r.name })
    }
    return map
  }, [project])

  const requiredBy = useMemo(() => {
    const map = new Map<string, { type: string; id: string; name: string }[]>()
    const visit = (
      node: ConditionNode,
      entity: { type: string; id: string; name: string },
    ) => {
      if (node.type === 'leaf' && node.refId && node.subject === 'sessionFlag')
        {
          const list = map.get(node.refId) ?? []
          list.push(entity)
          map.set(node.refId, list)
        }
      if (node.type === 'group')
        node.children.forEach((c) => visit(c, entity))
    }
    for (const a of project.actions)
      visit(a.eligibility, { type: 'action', id: a.id, name: a.name })
    for (const r of project.rules)
      visit(r.conditions, { type: 'rule', id: r.id, name: r.name })
    return map
  }, [project])

  if (project.narrativeFlags.length === 0)
    return <EmptyHint>No narrative flags.</EmptyHint>

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {project.narrativeFlags.map((f) => (
        <div
          key={f.id}
          className="rounded border border-border bg-panel-elevated p-3 text-xs"
        >
          <p className="font-medium">{f.name}</p>
          <p className="mt-2 text-muted-foreground">Set by</p>
          <ul className="mt-1 space-y-0.5">
            {(setBy.get(f.id) ?? []).map((x) => (
              <li key={`${x.type}-${x.id}`}>
                {x.type}: {x.name}
              </li>
            ))}
            {(setBy.get(f.id) ?? []).length === 0 && (
              <li className="text-muted-foreground">—</li>
            )}
          </ul>
          <p className="mt-2 text-muted-foreground">Required by</p>
          <ul className="mt-1 space-y-0.5">
            {(requiredBy.get(f.id) ?? []).map((x) => (
              <li key={`${x.type}-${x.id}`}>
                {x.type}: {x.name}
              </li>
            ))}
            {(requiredBy.get(f.id) ?? []).length === 0 && (
              <li className="text-muted-foreground">—</li>
            )}
          </ul>
        </div>
      ))}
    </div>
  )
}

function buildDialogueTree(project: Project, templates: DialogueTemplate[]) {
  const byAction = new Map<string, DialogueTemplate[]>()
  for (const t of templates) {
    const key = t.actionId ?? '__any__'
    const list = byAction.get(key) ?? []
    list.push(t)
    byAction.set(key, list)
  }

  const actionKeys = [...byAction.keys()].sort((a, b) => {
    if (a === '__any__') return 1
    if (b === '__any__') return -1
    const na = project.actions.find((x) => x.id === a)?.name ?? a
    const nb = project.actions.find((x) => x.id === b)?.name ?? b
    return na.localeCompare(nb)
  })

  return actionKeys.map((actionKey) => {
    const list = byAction.get(actionKey)!
    const byTier = new Map<string, DialogueTemplate[]>()
    for (const t of list) {
      const tk = t.outcomeTier ?? '__any__'
      const tierList = byTier.get(tk) ?? []
      tierList.push(t)
      byTier.set(tk, tierList)
    }
    const tierOrder: (OutcomeTier | '__any__')[] = [
      'negative',
      'neutral',
      'positive',
      'very_positive',
      '__any__',
    ]
    const tiers = tierOrder
      .filter((tk) => byTier.has(tk))
      .map((tk) => ({
        key: tk,
        label:
          tk === '__any__'
            ? 'Any outcome tier'
            : tierLabel(tk as OutcomeTier),
        items: byTier.get(tk)!.sort((a, b) => a.sortOrder - b.sortOrder),
      }))

    const label =
      actionKey === '__any__'
        ? 'Any action'
        : (project.actions.find((a) => a.id === actionKey)?.name ??
          'Unknown action')

    return { key: actionKey, label, tiers }
  })
}

function SessionTree({ project }: { project: Project }) {
  const sessions = [...project.sessions].sort(
    (a, b) =>
      new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  )

  if (sessions.length === 0) {
    return (
      <EmptyHint>
        No sessions yet. Run a simulation to grow this tree.
      </EmptyHint>
    )
  }

  const charName = (id: string) =>
    project.characters.find((c) => c.id === id)?.name ?? id.slice(0, 6)

  const actionName = (id: string) =>
    project.actions.find((a) => a.id === id)?.name ?? id.slice(0, 6)

  return (
    <div className="space-y-2">
      {sessions.map((s) => {
        const turns = project.turns
          .filter((t) => t.sessionId === s.id)
          .sort(
            (a, b) =>
              new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
          )
        const [a, b] = s.participantIds
        return (
          <EntityBranch
            key={s.id}
            title={`${charName(a)} ↔ ${charName(b)}`}
            meta={
              <>
                <Badge>{s.status}</Badge>
                <span className="text-muted-foreground">
                  {s.startedAt.slice(0, 16)} · {turns.length} turn
                  {turns.length === 1 ? '' : 's'}
                </span>
              </>
            }
          >
            {turns.length === 0 ? (
              <p className="text-xs text-muted-foreground">No turns recorded.</p>
            ) : (
              <ol className="relative space-y-2 border-l border-border pl-4">
                {turns.map((t, i) => (
                  <li key={t.id} className="text-xs">
                    <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-muted-foreground/70" />
                    <span className="font-medium text-foreground/90">
                      Turn {i + 1}: {actionName(t.actionId)}
                    </span>
                    <span className="text-muted-foreground">
                      {' '}
                      → {tierLabel(t.outcomeTier)}
                    </span>
                    <p className="mt-0.5 text-foreground/80">
                      “{t.renderedDialogue.slice(0, 100)}
                      {t.renderedDialogue.length > 100 ? '…' : ''}”
                    </p>
                    {t.matchedRuleIds.length > 0 && (
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        Rules:{' '}
                        {t.matchedRuleIds
                          .map(
                            (id) =>
                              project.rules.find((r) => r.id === id)?.name ??
                              id,
                          )
                          .join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </EntityBranch>
        )
      })}
    </div>
  )
}