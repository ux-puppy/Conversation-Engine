import { currentImportance } from '../../engine/memory'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'
import { Input, Label } from '../../components/ui/Input'

export function MemoryPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)

  if (!project) return null

  const captureRules = project.rules.filter(
    (r) => r.scope === 'memory' && r.memoryCapture,
  )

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
      <h3 className="mb-2 text-sm font-medium">Capture rules</h3>
      <ul className="mb-6 text-sm">
        {captureRules.length === 0 ? (
          <li className="text-muted-foreground">
            Add rules with scope &quot;memory&quot; in Conversation Rules.
          </li>
        ) : (
          captureRules.map((r) => (
            <li key={r.id} className="border-b border-border py-2">
              {r.name} → {r.memoryCapture?.eventType}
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
          <p className="text-sm text-muted-foreground">
            Memories appear when memory rules match during simulation.
          </p>
        )}
      </div>
      </PageScroll>
    </PageLayout>
  )
}