import { currentImportance } from '../../engine/memory'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'
import { Input, Label } from '../../components/ui/Input'

function EmptyPanel({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border bg-editor-shell/40 px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </p>
  )
}

export function MemoryPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)

  if (!project) return null

  const captureActions = project.dialogueActs.filter((a) => a.memoryCapture)

  return (
    <PageLayout>
      <PageScroll viewportClassName="pr-1">
      <h2 className="mb-4 text-lg font-semibold">Memory</h2>
      <div className="mb-6 max-w-md">
        <Label>Global decay rate per day</Label>
        <Input
          type="number"
          step={0.01}
          min={0}
          max={1}
          value={project.settings.memoryDecayPerDay}
          onChange={(e) =>
            patchProject((p) => {
              p.settings.memoryDecayPerDay = Number(e.target.value)
            })
          }
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Decay lowers effective importance; records are never deleted.
        </p>
      </div>
      <h3 className="mb-2 text-sm font-medium">Interaction memory capture</h3>
      <ul className="mb-6 text-sm">
        {captureActions.length === 0 ? (
          <li className="text-muted-foreground">
            Configure memory capture on interactions in the Interactions editor.
          </li>
        ) : (
          captureActions.map((a) => (
            <li key={a.id} className="border-b border-border py-2">
              {a.name} → {a.memoryCapture?.eventType}
            </li>
          ))
        )}
      </ul>
      <h3 className="mb-2 text-sm font-medium">Stored memories</h3>
      <div className="space-y-2">
        {project.memories.map((m) => {
          const owner = project.characters.find(
            (c) => c.id === m.ownerCharacterId,
          )
          return (
            <div
              key={m.id}
              className="rounded border border-border p-3 text-sm"
            >
              <strong>{owner?.name}</strong> · {m.eventType}
              <p>{m.content}</p>
              <p className="text-xs text-muted-foreground">
                Effective importance: {currentImportance(m).toFixed(1)} ·
                sentiment {m.sentiment} · {m.createdAt.slice(0, 10)}
              </p>
            </div>
          )
        })}
        {project.memories.length === 0 && (
          <EmptyPanel message="No memories right now" />
        )}
      </div>
      </PageScroll>
    </PageLayout>
  )
}