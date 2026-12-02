import { useMemo, useState } from 'react'
import {
  CollectionView,
  type CollectionFilterGroup,
} from '../../components/CollectionView'
import { TextArea } from '../../components/ui/Input'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { PageLayout } from '../../components/PageLayout'
import { TagMultiSelect } from '../../components/TagMultiSelect'
import { collectProjectTagSuggestions } from '../../lib/projectTags'
import type { DialogueLine, Project } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { newId } from '../../schema/ids'

type LineListItem = {
  id: string
  name: string
  subtitle?: string
  enabled?: boolean
  sortOrder?: number
  dialogueActId: string
}

function lineSubtitle(line: DialogueLine, project: Project): string {
  const act = project.dialogueActs.find((a) => a.id === line.dialogueActId)
  const topics = line.topics.join(', ')
  return [act?.intent ?? act?.name, topics].filter(Boolean).join(' · ')
}

export function DialoguePage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)
  const duplicateItem = useProjectStore((s) => s.duplicateItem)
  const updateItem = useProjectStore((s) => s.updateItem)
  const reorderItems = useProjectStore((s) => s.reorderItems)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const lines = useMemo(
    () =>
      [...(project?.dialogueLines ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.text.localeCompare(b.text),
      ),
    [project?.dialogueLines],
  )

  const items = useMemo((): LineListItem[] => {
    if (!project) return []
    return lines.map((line) => ({
      id: line.id,
      name: line.text.slice(0, 72) + (line.text.length > 72 ? '…' : ''),
      subtitle: lineSubtitle(line, project),
      enabled: line.enabled,
      sortOrder: line.sortOrder,
      dialogueActId: line.dialogueActId,
    }))
  }, [lines, project])

  const selected = useMemo(
    () => lines.find((l) => l.id === selectedId) ?? null,
    [lines, selectedId],
  )

  const filterGroups = useMemo((): CollectionFilterGroup<LineListItem>[] => {
    if (!project) return []
    return [
      {
        id: 'act',
        label: 'Dialogue act',
        options: [
          { value: '', label: 'All' },
          ...project.dialogueActs.map((a) => ({
            value: a.id,
            label: `${a.name} (${a.intent})`,
          })),
        ],
        match: (item, v) => !v || item.dialogueActId === v,
      },
    ]
  }, [project])

  const tagSuggestions = useMemo(
    () => (project ? collectProjectTagSuggestions(project) : []),
    [project],
  )

  if (!project) return null

  function addLine() {
    const act =
      project!.dialogueActs.find((a) => a.enabled) ?? project!.dialogueActs[0]
    if (!act) return
    const line: DialogueLine = {
      id: newId('line'),
      text: 'New dialogue line…',
      dialogueActId: act.id,
      intent: act.intent,
      topics: [],
      tones: [],
      emotionalContext: [],
      socialContext: [],
      tags: [],
      enabled: true,
      sortOrder: lines.length,
    }
    patchProject((p) => {
      p.dialogueLines.push(line)
    })
    setSelectedId(line.id)
  }

  return (
    <PageLayout>
      <div className="mb-4 shrink-0">
        <h2 className="text-lg font-semibold">Dialogue library</h2>
        <p className="text-xs text-muted-foreground">
          {lines.length} authored lines with retrieval metadata.
        </p>
      </div>
      <CollectionView
        title="Lines"
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={addLine}
        onDuplicate={(id) =>
          duplicateItem('dialogueLines', id, (item) => ({
            ...item,
            id: newId('line'),
            text: `${item.text.slice(0, 40)} (copy)`,
          }))
        }
        onToggle={(id) => {
          const line = lines.find((l) => l.id === id)
          if (line) updateItem('dialogueLines', id, { enabled: !line.enabled })
        }}
        onDelete={(id) => {
          patchProject((p) => {
            p.dialogueLines = p.dialogueLines.filter((l) => l.id !== id)
          })
          if (selectedId === id) setSelectedId(null)
        }}
        onReorder={(ids) => reorderItems('dialogueLines', ids)}
        filterGroups={filterGroups}
        getSearchText={(item) => {
          const line = lines.find((l) => l.id === item.id)
          if (!line) return item.name
          return [
            line.text,
            line.id,
            item.subtitle,
            line.tags.join(' '),
            line.topics.join(' '),
            line.tones.join(' '),
            line.intent,
          ]
            .filter(Boolean)
            .join(' ')
        }}
        emptyHint="Add dialogue lines for the retrieval engine."
        detail={
          selected ? (
            <LineEditor
              line={selected}
              project={project}
              tagSuggestions={tagSuggestions}
              onPatch={(patch) =>
                updateItem('dialogueLines', selected.id, patch)
              }
              onDialogueActChange={(actId) => {
                patchProject((p) => {
                  const l = p.dialogueLines.find((x) => x.id === selected.id)
                  const act = p.dialogueActs.find((a) => a.id === actId)
                  if (l) {
                    l.dialogueActId = actId
                    if (act) l.intent = act.intent
                  }
                })
              }}
            />
          ) : undefined
        }
      />
    </PageLayout>
  )
}

function LineEditor({
  line,
  project,
  tagSuggestions,
  onPatch,
  onDialogueActChange,
}: {
  line: DialogueLine
  project: Project
  tagSuggestions: string[]
  onPatch: (patch: Partial<DialogueLine>) => void
  onDialogueActChange: (actId: string) => void
}) {
  const intentOptions = useMemo(() => {
    const intents = new Set(
      project.dialogueActs.map((a) => a.intent).filter(Boolean),
    )
    return [...intents].sort().map((i) => ({ value: i, label: i }))
  }, [project.dialogueActs])

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-4">
      <h3 className="text-sm font-medium text-foreground">Edit line</h3>
      <InspectorSelect
        label="Dialogue act"
        value={line.dialogueActId}
        options={project.dialogueActs.map((a) => ({
          value: a.id,
          label: `${a.name} (${a.intent})`,
        }))}
        onChange={onDialogueActChange}
      />
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Text
        </label>
        <TextArea
          className="min-h-[8rem] font-mono text-sm"
          value={line.text}
          onChange={(e) => onPatch({ text: e.target.value })}
        />
        <p className="mt-1 text-[11px] text-muted-foreground">
          Placeholders: {'{actor_name}'}, {'{target_name}'}, {'{topic}'}
        </p>
      </div>
      <InspectorSelect
        label="Intent override"
        value={line.intent ?? ''}
        allowEmpty
        emptyLabel="(match act)"
        options={intentOptions}
        onChange={(v) => onPatch({ intent: v || undefined })}
      />
      <TagMultiSelect
        label="Topics"
        value={line.topics}
        suggestions={tagSuggestions}
        onChange={(topics) => onPatch({ topics })}
      />
      <TagMultiSelect
        label="Tones"
        value={line.tones}
        suggestions={tagSuggestions}
        onChange={(tones) => onPatch({ tones })}
      />
      <InspectorSelect
        label="Responds to intent"
        value={line.respondsToIntent ?? ''}
        allowEmpty
        emptyLabel="(none)"
        options={intentOptions}
        onChange={(v) => onPatch({ respondsToIntent: v || undefined })}
      />
    </div>
  )
}