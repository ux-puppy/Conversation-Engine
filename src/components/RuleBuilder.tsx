import type { ConditionGroup, ConditionNode } from '../schema/conditions'
import { emptyConditionGroup } from '../schema/conditions'
import { Button } from './ui/Button'
import { Input, Label } from './ui/Input'
import { CompactSelect } from './ui/compact-select'
import { SegmentedControl } from './ui/segmented-control'
import type { Project } from '../schema/entities'

type Props = {
  value: ConditionNode
  onChange: (v: ConditionNode) => void
  project: Project
}

const SUBJECTS = [
  'trait',
  'skill',
  'preference',
  'interest',
  'mood',
  'energy',
  'socialBattery',
  'affinity',
  'trust',
  'familiarity',
  'currentAction',
  'recentAction',
  'ownLastAction',
  'topic',
  'topicInterest',
  'sessionFlag',
  'relationshipFlag',
  'sessionAction',
  'sharedMemory',
] as const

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

const COMPARATORS = [
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'has',
  'notHas',
] as const

export function RuleBuilder({ value, onChange, project }: Props) {
  const root: ConditionGroup =
    value.type === 'group' ? value : emptyConditionGroup()

  function updateRoot(next: ConditionGroup) {
    onChange(next)
  }

  return (
    <div className="rounded-md border border-border p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Label section={false}>IF</Label>
        <div className="w-40">
          <SegmentedControl
            options={[
              { value: 'AND', label: 'AND' },
              { value: 'OR', label: 'OR' },
            ]}
            value={root.op}
            onChange={(v) => updateRoot({ ...root, op: v as 'AND' | 'OR' })}
            fullWidth
            compact
          />
        </div>
        <Button
          size="sm"
          variant="secondary"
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
      {root.children.map((child, idx) => (
        <div
          key={idx}
          className="mb-2 flex flex-wrap items-end gap-2 border-b border-border pb-2"
        >
          {child.type === 'leaf' ? (
            <>
              {!NO_WHO_SUBJECTS.has(child.subject) && (
              <div className="w-36">
                <SegmentedControl
                  options={[
                    { value: 'actor', label: 'Actor (speaker)' },
                    { value: 'target', label: 'Target (listener)' },
                  ]}
                  value={child.who}
                  onChange={(v) => {
                    const children = [...root.children]
                    children[idx] = {
                      ...child,
                      who: v as 'actor' | 'target',
                    }
                    updateRoot({ ...root, children })
                  }}
                  fullWidth
                  compact
                />
              </div>
              )}
              <CompactSelect
                className="w-32"
                value={child.subject}
                options={SUBJECTS.map((s) => ({ value: s, label: s }))}
                onChange={(v) => {
                  const children = [...root.children]
                  children[idx] = {
                    ...child,
                    subject: v as typeof child.subject,
                    refId: undefined,
                  }
                  updateRoot({ ...root, children })
                }}
              />
              {FLAG_SUBJECTS.has(child.subject) && (
                <CompactSelect
                  className="w-40"
                  allowEmpty
                  emptyLabel="Select…"
                  value={
                    child.subject === 'sessionAction'
                      ? child.refId ?? ''
                      : child.refId ?? ''
                  }
                  options={
                    child.subject === 'sessionAction'
                      ? project.actions.map((a) => ({
                          value: a.id,
                          label: a.name,
                        }))
                      : project.narrativeFlags.map((f) => ({
                          value: f.id,
                          label: f.name,
                        }))
                  }
                  onChange={(refId) => {
                    const children = [...root.children]
                    children[idx] = {
                      ...child,
                      refId: refId || undefined,
                    }
                    updateRoot({ ...root, children })
                  }}
                />
              )}
              {INTEREST_SUBJECTS.has(child.subject) && (
                <CompactSelect
                  className="w-36"
                  allowEmpty
                  emptyLabel="Interest…"
                  value={child.refId ?? ''}
                  options={project.interests.map((i) => ({
                    value: i.id,
                    label: i.name,
                  }))}
                  onChange={(refId) => {
                    const children = [...root.children]
                    children[idx] = {
                      ...child,
                      refId: refId || undefined,
                    }
                    updateRoot({ ...root, children })
                  }}
                />
              )}
              {['trait', 'skill', 'preference', 'interest'].includes(
                child.subject,
              ) && (
                <CompactSelect
                  className="w-36"
                  allowEmpty
                  emptyLabel="Select…"
                  value={child.refId ?? ''}
                  options={(
                    child.subject === 'trait'
                      ? project.traits
                      : child.subject === 'skill'
                        ? project.skills
                        : child.subject === 'preference'
                          ? project.preferences
                          : project.interests
                  ).map((d) => ({ value: d.id, label: d.name }))}
                  onChange={(refId) => {
                    const children = [...root.children]
                    children[idx] = {
                      ...child,
                      refId: refId || undefined,
                    }
                    updateRoot({ ...root, children })
                  }}
                />
              )}
              <CompactSelect
                className="w-24"
                value={child.comparator}
                options={COMPARATORS.map((c) => ({ value: c, label: c }))}
                onChange={(v) => {
                  const children = [...root.children]
                  children[idx] = {
                    ...child,
                    comparator: v as typeof child.comparator,
                  }
                  updateRoot({ ...root, children })
                }}
              />
              {FLAG_SUBJECTS.has(child.subject) &&
              !['has', 'notHas'].includes(child.comparator) ? null : ![
                  'has',
                  'notHas',
                ].includes(child.comparator) &&
                (ACTION_SUBJECTS.has(child.subject) ? (
                  <CompactSelect
                    className="w-40"
                    value={String(child.value)}
                    options={project.actions.map((a) => ({
                      value: a.id,
                      label: a.name,
                    }))}
                    onChange={(v) => {
                      const children = [...root.children]
                      children[idx] = { ...child, value: v }
                      updateRoot({ ...root, children })
                    }}
                  />
                ) : child.subject === 'topic' ||
                  child.subject === 'sharedMemory' ? (
                  <Input
                    className="w-28"
                    value={String(child.value)}
                    onChange={(e) => {
                      const children = [...root.children]
                      children[idx] = {
                        ...child,
                        value: e.target.value,
                      }
                      updateRoot({ ...root, children })
                    }}
                  />
                ) : INTEREST_SUBJECTS.has(child.subject) ? null : (
                  <Input
                    className="w-20"
                    type="number"
                    value={Number(child.value)}
                    onChange={(e) => {
                      const children = [...root.children]
                      children[idx] = {
                        ...child,
                        value: Number(e.target.value),
                      }
                      updateRoot({ ...root, children })
                    }}
                  />
                ))}
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  updateRoot({
                    ...root,
                    children: root.children.filter((_, i) => i !== idx),
                  })
                }}
              >
                Remove
              </Button>
            </>
          ) : null}
        </div>
      ))}
    </div>
  )
}