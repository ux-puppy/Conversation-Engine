import { PageLayout, PageScroll } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'
import { Input, Label } from '../../components/ui/Input'
import { ensureRelationships } from '../../engine/effects'
import { enabledRelationshipProperties } from '../../lib/relationshipProperties'
import { clampRelationshipField } from '../../lib/relationshipProperties'

export function RelationshipsPage() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)

  if (!project) return null

  const active = project.characters.filter((c) => c.status === 'active')
  const properties = enabledRelationshipProperties(project)

  const proj = project

  function getRel(sourceId: string, targetId: string) {
    return (
      proj.relationships.find(
        (r) =>
          r.sourceCharacterId === sourceId &&
          r.targetCharacterId === targetId,
      ) ?? ensureRelationships(proj, sourceId, targetId).ab
    )
  }

  function updateRel(
    sourceId: string,
    targetId: string,
    field: string,
    value: number,
  ) {
    patchProject((p) => {
      let rel = p.relationships.find(
        (r) =>
          r.sourceCharacterId === sourceId &&
          r.targetCharacterId === targetId,
      )
      if (!rel) {
        rel = ensureRelationships(p, sourceId, targetId).ab
        p.relationships.push(rel)
      }
      const row = rel as Record<string, number>
      row[field] = clampRelationshipField(p, field, value)
    })
  }

  return (
    <PageLayout>
      <h2 className="mb-2 shrink-0 text-lg font-semibold">Relationships</h2>
      <p className="mb-4 shrink-0 text-sm text-muted-foreground">
        Directed values: A→B can differ from B→A. Configure scales under
        Definition Libraries → Relationship.
      </p>
      {active.length < 2 ? (
        <p className="text-sm">Add at least two active characters.</p>
      ) : (
        <PageScroll viewportClassName="overflow-x-auto pr-1">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-2">From → To</th>
                {properties.map((p) => (
                  <th key={p.id} className="p-2">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.flatMap((from) =>
                active
                  .filter((to) => to.id !== from.id)
                  .map((to) => {
                    const rel = getRel(from.id, to.id)
                    const row = rel as Record<string, number>
                    return (
                      <tr
                        key={`${from.id}_${to.id}`}
                        className="border-b border-border"
                      >
                        <td className="p-2">
                          {from.name} → {to.name}
                        </td>
                        {properties.map((prop) => (
                          <td key={prop.id} className="p-2">
                            <Input
                              type="number"
                              className="w-20"
                              value={row[prop.id] ?? 0}
                              onChange={(e) =>
                                updateRel(
                                  from.id,
                                  to.id,
                                  prop.id,
                                  Number(e.target.value),
                                )
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  }),
              )}
            </tbody>
          </table>
        </PageScroll>
      )}
      {active.length >= 2 && (
        <div className="mt-6 max-w-md shrink-0">
          <h3 className="text-sm font-medium">Defaults for new pairs</h3>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {properties.map((p) => (
              <div key={p.id}>
                <Label>{p.name}</Label>
                <Input
                  type="number"
                  value={project.settings.relationshipDefaults[p.id] ?? p.defaultValue}
                  onChange={(e) =>
                    patchProject((draft) => {
                      draft.settings.relationshipDefaults[p.id] = Number(
                        e.target.value,
                      )
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </PageLayout>
  )
}