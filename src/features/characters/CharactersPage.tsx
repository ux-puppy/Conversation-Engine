import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ItemContextMenu } from '../../components/ItemContextMenu'
import { Button } from '../../components/ui/Button'
import { Input, Label, TextArea } from '../../components/ui/Input'
import { SliderControl } from '../../components/ui/slider-control'
import { currentImportance } from '../../engine/memory'
import {
  defaultEmotionalState,
  enabledFeelingStats,
  feelingStatLabel,
} from '../../lib/emotionalFeelings'
import { ToggleChipGroup } from '../../components/ui/toggle-chip-group'
import { identityOptionsForPicker } from '../../schema/characterIdentity'
import { CharacterGalleryCard } from './CharacterGalleryCard'
import { newId } from '../../schema/ids'
import {
  CharacterSchema,
  type Character,
  type Project,
  type Relationship,
} from '../../schema/entities'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import {
  enabledRelationshipProperties,
  relationshipPropertyLabel,
} from '../../lib/relationshipProperties'
import { useProjectStore } from '../../store/projectStore'

export function CharactersPage() {
  const project = useProjectStore((s) => s.project)
  const addItem = useProjectStore((s) => s.addItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const removeCharacter = useProjectStore((s) => s.removeCharacter)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const chars = useMemo(() => {
    if (!project) return []
    return project.characters.filter((c) => {
      if (c.status === 'archived') return false
      if (!query) return true
      return c.name.toLowerCase().includes(query.toLowerCase())
    })
  }, [project, query])

  if (!project) return null

  function addCharacter() {
    const c = CharacterSchema.parse({
      id: newId('char'),
      name: 'New character',
      description: '',
      traitAssignments: [],
      interestValues: [],
      socialPreferenceValues: [],
      skillLevels: [],
      sexualPreferenceIds: [],
      resources: {},
      emotionalState: defaultEmotionalState(project ?? undefined),
      status: 'active',
    })
    addItem('characters', c)
    navigate(`/characters/${c.id}`)
  }

  return (
    <PageLayout>
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <h2 className="text-lg font-semibold">Characters</h2>
        <Button onClick={addCharacter}>Add character</Button>
      </div>
      <Input
        className="mb-4 w-full shrink-0"
        placeholder="Search characters…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {chars.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No characters yet. Create your cast to run conversations.
        </p>
      ) : (
        <PageScroll viewportClassName="pr-1">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {chars.map((c) => (
            <ItemContextMenu
              key={c.id}
              label={c.name}
              items={[
                {
                  id: 'open',
                  label: 'Open',
                  onSelect: () => navigate(`/characters/${c.id}`),
                },
                {
                  id: 'duplicate',
                  label: 'Duplicate',
                  onSelect: () => {
                    const copyId = newId('char')
                    duplicateItem('characters', c.id, (ch) => ({
                      ...ch,
                      id: copyId,
                      name: `${ch.name} (copy)`,
                    }))
                    navigate(`/characters/${copyId}`)
                  },
                },
                {
                  id: 'archive',
                  label: c.status === 'archived' ? 'Restore' : 'Archive',
                  onSelect: () =>
                    updateItem('characters', c.id, {
                      status: c.status === 'archived' ? 'active' : 'archived',
                    }),
                },
                {
                  id: 'delete',
                  label: 'Delete…',
                  variant: 'danger',
                  separatorBefore: true,
                  onSelect: () => {
                    if (
                      !window.confirm(
                        `Delete “${c.name}”? Relationships, memories, and sessions for this character will be removed.`,
                      )
                    ) {
                      return
                    }
                    removeCharacter(c.id)
                  },
                },
              ]}
            >
              <CharacterGalleryCard character={c} project={project} />
            </ItemContextMenu>
          ))}
        </div>
        </PageScroll>
      )}
    </PageLayout>
  )
}

const sections = [
  'Identity',
  'Personality',
  'Preferences',
  'Skills',
  'Emotional State',
  'Relationships',
  'Memories',
  'History',
] as const

export function CharacterEditorPage() {
  const { id } = useParams()
  const project = useProjectStore((s) => s.project)
  const updateItem = useProjectStore((s) => s.updateItem)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const removeCharacter = useProjectStore((s) => s.removeCharacter)
  const navigate = useNavigate()
  const [section, setSection] =
    useState<(typeof sections)[number]>('Identity')
  const [dirty, setDirty] = useState(false)
  const [draft, setDraft] = useState<Character | null>(null)

  const character = project?.characters.find((c) => c.id === id)

  useEffect(() => {
    if (character) setDraft(structuredClone(character))
  }, [character?.id, character])

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  if (!project || !character || !draft) {
    return (
      <p className="text-sm text-muted-foreground">
        Character not found.{' '}
        <Link to="/characters" className="text-foreground/80">
          Back
        </Link>
      </p>
    )
  }

  function save() {
    if (!draft) return
    updateItem('characters', draft.id, draft)
    setDirty(false)
  }

  function patch(patch: Partial<Character>) {
    setDraft((d) => (d ? { ...d, ...patch } : d))
    setDirty(true)
  }

  const rels = project.relationships.filter(
    (r) =>
      r.sourceCharacterId === character.id ||
      r.targetCharacterId === character.id,
  )

  const sessions = project.sessions.filter((s) =>
    s.participantIds.includes(character.id),
  )

  const memories = project.memories.filter(
    (m) => m.ownerCharacterId === character.id,
  )

  function deleteCharacter() {
    if (!draft) return
    if (
      !window.confirm(
        `Delete “${draft.name}”? Relationships, memories, and sessions for this character will be removed.`,
      )
    ) {
      return
    }
    removeCharacter(draft.id)
    navigate('/characters')
  }

  return (
    <ItemContextMenu
      label={draft.name}
      items={[
        {
          id: 'save',
          label: 'Save changes',
          disabled: !dirty,
          onSelect: save,
        },
        {
          id: 'duplicate',
          label: 'Duplicate',
          onSelect: () =>
            duplicateItem('characters', draft.id, (c) => ({
              ...c,
              id: newId('char'),
              name: `${c.name} (copy)`,
            })),
        },
        {
          id: 'archive',
          label: draft.status === 'archived' ? 'Restore' : 'Archive',
          onSelect: () =>
            patch({
              status: draft.status === 'archived' ? 'active' : 'archived',
            }),
        },
        {
          id: 'delete',
          label: 'Delete…',
          variant: 'danger',
          separatorBefore: true,
          onSelect: deleteCharacter,
        },
      ]}
    >
      <PageLayout>
      <div className="mb-4 flex shrink-0 flex-wrap items-center gap-2">
        <Link to="/characters" className="text-sm text-foreground/80">
          ← Gallery
        </Link>
        <h2 className="text-lg font-semibold">{draft.name}</h2>
        {dirty && (
          <span className="text-xs text-ce-warning">Unsaved changes</span>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={save} disabled={!dirty}>
            Save
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              duplicateItem('characters', draft.id, (c) => ({
                ...c,
                id: newId('char'),
                name: `${c.name} (copy)`,
              }))
            }
          >
            Duplicate
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              patch({
                status: draft.status === 'archived' ? 'active' : 'archived',
              })
            }}
          >
            {draft.status === 'archived' ? 'Restore' : 'Archive'}
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 gap-4">
        <nav className="flex w-40 shrink-0 flex-col gap-1">
          {sections.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                if (dirty && !confirm('Discard unsaved changes?')) return
                setSection(s)
              }}
              className={`rounded-md px-2 py-1.5 text-left text-sm ${
                section === s
                  ? 'bg-panel-elevated'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {s}
            </button>
          ))}
        </nav>
        <OverlayScrollArea
          className="min-h-0 min-w-0 flex-1 rounded-lg border border-border bg-panel"
          viewportClassName="p-4"
        >
          <div className="w-full min-w-0">
          {section === 'Identity' && (
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </div>
              <div>
                <Label>Age bracket</Label>
                <ToggleChipGroup
                  className="mt-1.5"
                  options={identityOptionsForPicker(project.ageBrackets)}
                  value={draft.ageBracketId}
                  onChange={(next) =>
                    patch({
                      ageBracketId: next as string | undefined,
                      age: undefined,
                    })
                  }
                />
              </div>
              <div>
                <Label>Gender</Label>
                <ToggleChipGroup
                  className="mt-1.5"
                  options={identityOptionsForPicker(project.genders)}
                  value={draft.genderId}
                  onChange={(next) =>
                    patch({ genderId: next as string | undefined })
                  }
                />
              </div>
              <div>
                <Label>Sexual preference</Label>
                <p className="mb-1 text-[11px] text-muted-foreground">
                  Options from Definition Libraries → Sexual preference.
                </p>
                <ToggleChipGroup
                  multiple
                  options={identityOptionsForPicker(project.sexualAttractions)}
                  value={draft.sexualPreferenceIds}
                  onChange={(next) =>
                    patch({
                      sexualPreferenceIds: (next ?? []) as string[],
                    })
                  }
                />
              </div>
              <div>
                <Label>Pronouns</Label>
                <Input
                  value={draft.pronouns ?? ''}
                  onChange={(e) => patch({ pronouns: e.target.value })}
                />
              </div>
              <div>
                <Label>Description</Label>
                <TextArea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </div>
              <div>
                <Label>Avatar (emoji or label)</Label>
                <Input
                  value={draft.avatarRef ?? ''}
                  onChange={(e) => patch({ avatarRef: e.target.value })}
                />
              </div>
            </div>
          )}
          {section === 'Personality' && (
            <AssignmentList
              title="Traits"
              defs={project.traits}
              min={0}
              max={5}
              values={draft.traitAssignments.map((t) => ({
                id: t.traitId,
                value: t.strength,
              }))}
              onChange={(id, value) => {
                const next = [...draft.traitAssignments]
                const idx = next.findIndex((t) => t.traitId === id)
                if (idx >= 0) next[idx] = { traitId: id, strength: value }
                else next.push({ traitId: id, strength: value })
                patch({ traitAssignments: next })
              }}
            />
          )}
          {section === 'Preferences' && (
            <>
              <AssignmentList
                title="Interests (-3 to +3)"
                defs={project.interests}
                min={-3}
                max={3}
                values={draft.interestValues.map((t) => ({
                  id: t.interestId,
                  value: t.value,
                }))}
                onChange={(id, value) => {
                  const next = [...draft.interestValues]
                  const idx = next.findIndex((t) => t.interestId === id)
                  if (idx >= 0) next[idx] = { interestId: id, value }
                  else next.push({ interestId: id, value })
                  patch({ interestValues: next })
                }}
              />
              <div className="mt-4">
                <AssignmentList
                  title="Social preferences (-3 to +3)"
                  defs={project.preferences}
                  min={-3}
                  max={3}
                  values={draft.socialPreferenceValues.map((t) => ({
                    id: t.preferenceId,
                    value: t.value,
                  }))}
                  onChange={(id, value) => {
                    const next = [...draft.socialPreferenceValues]
                    const idx = next.findIndex((t) => t.preferenceId === id)
                    if (idx >= 0) next[idx] = { preferenceId: id, value }
                    else next.push({ preferenceId: id, value })
                    patch({ socialPreferenceValues: next })
                  }}
                />
              </div>
            </>
          )}
          {section === 'Skills' && (
            <AssignmentList
              title="Skills (0–5)"
              defs={project.skills}
              min={0}
              max={5}
              values={draft.skillLevels.map((t) => ({
                id: t.skillId,
                value: t.level,
              }))}
              onChange={(id, value) => {
                const next = [...draft.skillLevels]
                const idx = next.findIndex((t) => t.skillId === id)
                if (idx >= 0) next[idx] = { skillId: id, level: value }
                else next.push({ skillId: id, level: value })
                patch({ skillLevels: next })
              }}
            />
          )}
          {section === 'Emotional State' && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Feeling stats use −100…100 (negative pole ← → positive pole).
                Overall mood feeds eligibility and reaction scoring.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {enabledFeelingStats(project).map((stat) => {
                  const min = stat.kind === 'vital' ? 0 : -100
                  const value =
                    (draft.emotionalState as Record<string, number>)[stat.id] ??
                    0
                  return (
                    <SliderControl
                      key={stat.id}
                      label={feelingStatLabel(stat)}
                      value={value}
                      min={min}
                      max={100}
                      step={1}
                      onChange={(val) =>
                        patch({
                          emotionalState: {
                            ...draft.emotionalState,
                            [stat.id]: val,
                          },
                        })
                      }
                    />
                  )
                })}
              </div>
            </div>
          )}
          {section === 'Relationships' && (
            <CharacterRelationshipsPanel
              characterId={character.id}
              project={project}
              rels={rels}
            />
          )}
          {section === 'Memories' && (
            <>
              {memories.length === 0 ? (
                <EmptyPanel message="No memories right now" />
              ) : (
                <ul className="space-y-2 text-sm">
                  {memories.map((m) => (
                    <li
                      key={m.id}
                      className="rounded border border-border p-2"
                    >
                      <strong>{m.eventType}</strong>: {m.content}
                      <span className="block text-xs text-muted-foreground">
                        importance {currentImportance(m).toFixed(1)} ·
                        sentiment {m.sentiment}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {section === 'History' && (
            <>
              {sessions.length === 0 ? (
                <EmptyPanel message="No conversation history yet" />
              ) : (
                <ul className="space-y-1 text-sm">
                  {sessions.slice(0, 10).map((s) => (
                    <li key={s.id}>
                      Session {s.startedAt.slice(0, 10)} — {s.status}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          </div>
        </OverlayScrollArea>
      </div>
      </PageLayout>
    </ItemContextMenu>
  )
}

function EmptyPanel({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border bg-editor-shell/40 px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </p>
  )
}

function ValueBar({
  label,
  value,
  min = 0,
  max = 100,
}: {
  label: string
  value: number
  min?: number
  max?: number
}) {
  const span = max - min
  const pct =
    span > 0 ? Math.min(100, Math.max(0, ((value - min) / span) * 100)) : 0
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <span className="min-w-0 truncate text-muted-foreground">{label}</span>
        <span className="shrink-0 tabular-nums font-medium text-foreground">
          {value}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-panel">
        <div
          className="h-full rounded-full bg-foreground/30 transition-[width]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function CharacterRelationshipsPanel({
  characterId,
  project,
  rels,
}: {
  characterId: string
  project: Project
  rels: Relationship[]
}) {
  const properties = enabledRelationshipProperties(project)
  const character = project.characters.find((c) => c.id === characterId)
  const youLabel = character?.name ?? 'You'

  const otherIds = useMemo(() => {
    const ids = new Set<string>()
    for (const r of rels) {
      ids.add(
        r.sourceCharacterId === characterId
          ? r.targetCharacterId
          : r.sourceCharacterId,
      )
    }
    return [...ids].sort((a, b) => {
      const na =
        project.characters.find((c) => c.id === a)?.name ?? a
      const nb =
        project.characters.find((c) => c.id === b)?.name ?? b
      return na.localeCompare(nb)
    })
  }, [rels, characterId, project.characters])

  if (otherIds.length === 0) {
    return <EmptyPanel message="No relationship records yet" />
  }

  function findDirected(sourceId: string, targetId: string) {
    return project.relationships.find(
      (r) =>
        r.sourceCharacterId === sourceId &&
        r.targetCharacterId === targetId,
    )
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      {otherIds.map((otherId) => {
        const other = project.characters.find((c) => c.id === otherId)
        const toward = findDirected(characterId, otherId)
        const from = findDirected(otherId, characterId)
        const otherName = other?.name ?? 'Unknown'

        return (
          <article
            key={otherId}
            className="overflow-hidden rounded-lg border border-border bg-editor-shell/40"
          >
            <header className="border-b border-border bg-panel px-3 py-2">
              <h3 className="text-sm font-semibold text-foreground">
                {otherName}
              </h3>
            </header>
            <div className="grid gap-0 sm:grid-cols-2 sm:divide-x sm:divide-border">
              <RelationshipDirectionColumn
                title={`${youLabel} → ${otherName}`}
                subtitle="Your view of them"
                rel={toward}
                properties={properties}
              />
              <RelationshipDirectionColumn
                title={`${otherName} → ${youLabel}`}
                subtitle="Their view of you"
                rel={from}
                properties={properties}
              />
            </div>
          </article>
        )
      })}
    </div>
  )
}

function RelationshipDirectionColumn({
  title,
  subtitle,
  rel,
  properties,
}: {
  title: string
  subtitle: string
  rel: Relationship | undefined
  properties: ReturnType<typeof enabledRelationshipProperties>
}) {
  const row = rel as Record<string, number> | undefined

  return (
    <div className="min-w-0 p-3">
      <div className="mb-3">
        <p className="text-xs font-medium text-foreground">{title}</p>
        <p className="text-[11px] text-muted-foreground">{subtitle}</p>
      </div>
      {!rel ? (
        <p className="text-xs text-muted-foreground">No directed record</p>
      ) : (
        <div className="space-y-2.5">
          {properties.map((prop) => (
            <ValueBar
              key={prop.id}
              label={relationshipPropertyLabel(prop)}
              value={row?.[prop.id] ?? prop.defaultValue}
              min={prop.kind === 'bipolar' ? -100 : 0}
              max={100}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AssignmentList({
  title,
  defs,
  values,
  min,
  max,
  onChange,
}: {
  title: string
  defs: { id: string; name: string; enabled?: boolean }[]
  values: { id: string; value: number }[]
  min: number
  max: number
  onChange: (id: string, value: number) => void
}) {
  return (
    <div className="w-full min-w-0">
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <div className="grid w-full gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {defs.filter((d) => d.enabled !== false).map((d) => {
          const v = values.find((x) => x.id === d.id)?.value ?? 0
          return (
            <SliderControl
              key={d.id}
              label={d.name}
              value={v}
              min={min}
              max={max}
              step={1}
              onChange={(val) => onChange(d.id, val)}
            />
          )
        })}
      </div>
    </div>
  )
}