import { useMemo } from 'react'
import type { ConditionGroup, ConditionLeaf, ConditionNode } from '../schema/conditions'
import { emptyConditionGroup } from '../schema/conditions'
import {
  COMPARATOR_OPTIONS,
} from '../lib/conditionLabels'
import { buildSubjectOptions } from '../lib/conditionSubjects'
import { fieldCaption, labeledField } from '../lib/fieldStyles'
import { cn } from '../lib/utils'
import type { Project } from '../schema/entities'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { CompactSelect } from './ui/compact-select'
import { SegmentedControl } from './ui/segmented-control'

type Props = {
  value: ConditionNode
  onChange: (v: ConditionNode) => void
  project: Project
  className?: string
}

function collectKnownFlagIds(project: Project): string[] {
  const ids = new Set<string>()
  for (const s of project.sessions) {
    for (const f of s.narrative?.flags ?? []) ids.add(f)
  }
  for (const r of project.relationships) {
    for (const f of r.narrativeFlags ?? []) ids.add(f)
  }
  return [...ids].sort()
}

const ACTION_SUBJECTS = new Set([
  'currentAction',
  'recentAction',
  'ownLastAction',
])
const NO_WHO_SUBJECTS = new Set([
  'currentAction',
  'recentAction',
  'ownLastAction',
  'topicInterest',
  'sessionFlag',
  'sessionAction',
  'sharedMemory',
  'topic',
])
const FLAG_SUBJECTS = new Set([
  'sessionFlag',
  'relationshipFlag',
  'sessionAction',
])
const INTEREST_SUBJECTS = new Set(['topicInterest'])

export function RuleBuilder({ value, onChange, project, className }: Props) {
  const root: ConditionGroup =
    value.type === 'group' ? value : emptyConditionGroup()

  function updateRoot(next: ConditionGroup) {
    onChange(next)
  }

  return (
    <div
      className={cn(
        'w-full min-w-0 rounded-lg border border-border bg-panel-elevated/20 p-3',
        className,
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
            If
          </span>
          <Button
            size="sm"
            variant="secondary"
            className="shrink-0"
            onClick={() =>
            updateRoot({
              ...root,
              children: [
                ...root.children,
                {
                  type: 'leaf',
                  who: 'target',
                  subject: 'mood',
                  comparator: 'gte',
                  value: 0,
                },
              ],
            })
            }
          >
            Add condition
          </Button>
        </div>
        <FieldSlot label="Match conditions" className="w-full min-w-0">
          <SegmentedControl
            options={[
              {
                value: 'AND',
                label: 'AND',
                tooltip: 'All conditions must match',
              },
              {
                value: 'OR',
                label: 'OR',
                tooltip: 'Any condition can match',
              },
            ]}
            value={root.op}
            onChange={(v) => updateRoot({ ...root, op: v as 'AND' | 'OR' })}
            fullWidth
            compact
          />
        </FieldSlot>
      </div>

      {root.children.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">
          No conditions — this group is vacuously true.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {root.children.map((child, idx) =>
            child.type === 'leaf' ? (
              <li key={idx}>
                <ConditionLeafEditor
                  index={idx}
                  leaf={child}
                  project={project}
                  onChange={(nextLeaf) => {
                    const children = [...root.children]
                    children[idx] = nextLeaf
                    updateRoot({ ...root, children })
                  }}
                  onRemove={() =>
                    updateRoot({
                      ...root,
                      children: root.children.filter((_, i) => i !== idx),
                    })
                  }
                />
              </li>
            ) : null,
          )}
        </ul>
      )}
    </div>
  )
}

function FieldSlot({
  label,
  className,
  children,
}: {
  label: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn(labeledField, className)}>
      <span className={fieldCaption}>{label}</span>
      {children}
    </div>
  )
}

function ConditionLeafEditor({
  index,
  leaf,
  project,
  onChange,
  onRemove,
}: {
  index: number
  leaf: ConditionLeaf
  project: Project
  onChange: (leaf: ConditionLeaf) => void
  onRemove: () => void
}) {
  const subjectOptions = useMemo(
    () => buildSubjectOptions(project),
    [project],
  )
  const showWho = !NO_WHO_SUBJECTS.has(leaf.subject)
  const showFlagRef = FLAG_SUBJECTS.has(leaf.subject)
  const showInterestRef = INTEREST_SUBJECTS.has(leaf.subject)
  const showDefinitionRef = ['trait', 'skill', 'preference', 'interest'].includes(
    leaf.subject,
  )
  const hideValueForFlag =
    FLAG_SUBJECTS.has(leaf.subject) &&
    !['has', 'notHas'].includes(leaf.comparator)
  const hideValueForComparator = ['has', 'notHas'].includes(leaf.comparator)
  const showValue =
    !hideValueForFlag &&
    !hideValueForComparator &&
    !INTEREST_SUBJECTS.has(leaf.subject)

  return (
    <article className="rounded-lg border border-border bg-panel p-3 shadow-sm">
      <header className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Condition {index + 1}
        </span>
        <Button size="sm" variant="ghost" className="text-ce-negative" onClick={onRemove}>
          Remove
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {showWho ? (
          <FieldSlot label="Who" className="sm:col-span-2">
            <SegmentedControl
              options={[
                {
                  value: 'actor',
                  label: 'Speaker',
                  tooltip: 'Actor (who is performing the action)',
                },
                {
                  value: 'target',
                  label: 'Listener',
                  tooltip: 'Target (who receives the action)',
                },
              ]}
              value={leaf.who}
              onChange={(v) => onChange({ ...leaf, who: v as 'actor' | 'target' })}
              fullWidth
              compact
            />
          </FieldSlot>
        ) : null}

        <FieldSlot label="Checks">
          <CompactSelect
            className="w-full"
            value={leaf.subject}
            options={subjectOptions}
            onChange={(v) =>
              onChange({
                ...leaf,
                subject: v as typeof leaf.subject,
                refId: undefined,
              })
            }
          />
        </FieldSlot>

        {showDefinitionRef ? (
          <FieldSlot
            label={
              leaf.subject === 'trait'
                ? 'Trait'
                : leaf.subject === 'skill'
                  ? 'Skill'
                  : leaf.subject === 'preference'
                    ? 'Preference'
                    : 'Interest'
            }
          >
            <CompactSelect
              className="w-full"
              allowEmpty
              emptyLabel="Select…"
              value={leaf.refId ?? ''}
              options={(
                leaf.subject === 'trait'
                  ? project.traits
                  : leaf.subject === 'skill'
                    ? project.skills
                    : leaf.subject === 'preference'
                      ? project.preferences
                      : project.interests
              ).map((d) => ({ value: d.id, label: d.name }))}
              onChange={(refId) =>
                onChange({ ...leaf, refId: refId || undefined })
              }
            />
          </FieldSlot>
        ) : null}

        {showFlagRef ? (
          <FieldSlot
            label={
              leaf.subject === 'sessionAction' ? 'Action' : 'Flag'
            }
          >
            <CompactSelect
              className="w-full"
              allowEmpty
              emptyLabel="Select…"
              value={leaf.refId ?? ''}
              options={
                leaf.subject === 'sessionAction'
                  ? project.dialogueActs.map((a) => ({
                      value: a.id,
                      label: a.name,
                    }))
                  : collectKnownFlagIds(project).map((id) => ({
                      value: id,
                      label: id,
                    }))
              }
              onChange={(refId) =>
                onChange({ ...leaf, refId: refId || undefined })
              }
            />
          </FieldSlot>
        ) : null}

        {showInterestRef ? (
          <FieldSlot label="Interest">
            <CompactSelect
              className="w-full"
              allowEmpty
              emptyLabel="Interest…"
              value={leaf.refId ?? ''}
              options={project.interests.map((i) => ({
                value: i.id,
                label: i.name,
              }))}
              onChange={(refId) =>
                onChange({ ...leaf, refId: refId || undefined })
              }
            />
          </FieldSlot>
        ) : null}

        <FieldSlot label="Comparison">
          <CompactSelect
            className="w-full"
            value={leaf.comparator}
            options={COMPARATOR_OPTIONS}
            onChange={(v) =>
              onChange({
                ...leaf,
                comparator: v as typeof leaf.comparator,
              })
            }
          />
        </FieldSlot>

        {showValue ? (
          <FieldSlot label="Value">
            {ACTION_SUBJECTS.has(leaf.subject) ? (
              <CompactSelect
                className="w-full"
                value={String(leaf.value)}
                options={project.dialogueActs.map((a) => ({
                  value: a.id,
                  label: a.name,
                }))}
                onChange={(v) => onChange({ ...leaf, value: v })}
              />
            ) : leaf.subject === 'topic' || leaf.subject === 'sharedMemory' ? (
              <Input
                className="w-full"
                value={String(leaf.value)}
                onChange={(e) => onChange({ ...leaf, value: e.target.value })}
              />
            ) : (
              <Input
                className="w-full"
                type="number"
                value={Number(leaf.value)}
                onChange={(e) =>
                  onChange({ ...leaf, value: Number(e.target.value) })
                }
              />
            )}
          </FieldSlot>
        ) : null}
      </div>
    </article>
  )
}