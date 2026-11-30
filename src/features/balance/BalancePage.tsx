import { useEffect, useState } from 'react'
import { runBatch, type BatchPolicy, type BatchResult } from '../../engine/batch'
import { Button } from '../../components/ui/Button'
import { Input, Label } from '../../components/ui/Input'
import { InspectorSelect } from '../../components/ui/inspector-select'
import { PageLayout, PageScroll } from '../../components/PageLayout'
import { useProjectStore } from '../../store/projectStore'

export function BalancePage() {
  const project = useProjectStore((s) => s.project)
  const [playerId, setPlayerId] = useState('')
  const [npcId, setNpcId] = useState('')
  const [runs, setRuns] = useState(20)
  const [maxTurns, setMaxTurns] = useState(12)
  const [policy, setPolicy] = useState<BatchPolicy>('random')
  const [result, setResult] = useState<BatchResult | null>(null)

  const characters = project?.characters ?? []

  useEffect(() => {
    if (!project || playerId) return
    if (characters[0]) setPlayerId(characters[0].id)
    if (characters[1]) setNpcId(characters[1].id)
  }, [project, characters, playerId])

  if (!project) return null

  function run() {
    if (!playerId || !npcId) return
    const snapshot = structuredClone(project)!
    snapshot.settings.deterministicMode = true
    setResult(
      runBatch({
        project: snapshot,
        playerId,
        npcId,
        runs,
        maxTurns,
        policy,
      }),
    )
  }

  const actionName = new Map(project.actions.map((a) => [a.id, a.name]))

  return (
    <PageLayout>
      <PageScroll viewportClassName="max-w-2xl space-y-4 pr-1">
      <h2 className="text-lg font-semibold">Balance batch</h2>
      <p className="text-sm text-muted-foreground">
        Run many simulated chats in memory (never saved). Uses deterministic
        mode for repeatable results.
      </p>
      <InspectorSelect
        label="Player"
        value={playerId}
        options={characters.map((c) => ({ value: c.id, label: c.name }))}
        onChange={setPlayerId}
      />
      <InspectorSelect
        label="NPC"
        value={npcId}
        options={characters.map((c) => ({ value: c.id, label: c.name }))}
        onChange={setNpcId}
      />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Runs</Label>
          <Input
            type="number"
            value={runs}
            onChange={(e) => setRuns(Number(e.target.value) || 1)}
          />
        </div>
        <div>
          <Label>Max turns per run</Label>
          <Input
            type="number"
            value={maxTurns}
            onChange={(e) => setMaxTurns(Number(e.target.value) || 1)}
          />
        </div>
      </div>
      <InspectorSelect
        label="Policy"
        value={policy}
        options={[
          { value: 'random', label: 'Random eligible action' },
          { value: 'highest_score', label: 'Highest base score' },
        ]}
        onChange={(v) => setPolicy(v as BatchPolicy)}
      />
      <Button onClick={run}>Run batch</Button>
      {result && (
        <div className="space-y-4 border-t border-border pt-4 text-sm">
          <p>
            Avg turns: <strong>{result.avgTurns.toFixed(2)}</strong> · NPC end
            rate: <strong>{(result.npcEndRate * 100).toFixed(1)}%</strong>
          </p>
          <p>
            Relationship Δ (avg): affinity {result.relationshipDeltas.affinity.toFixed(2)}, trust{' '}
            {result.relationshipDeltas.trust.toFixed(2)}, familiarity{' '}
            {result.relationshipDeltas.familiarity.toFixed(2)}
          </p>
          <section>
            <h3 className="font-medium">Tier distribution (player moves)</h3>
            {Object.entries(result.tierCounts).map(([actionId, tiers]) => (
              <div key={actionId} className="mt-2">
                <div className="text-xs text-muted-foreground">
                  {actionName.get(actionId) ?? actionId}
                </div>
                {Object.entries(tiers).map(([tier, n]) => (
                  <BarRow key={tier} label={tier} value={n} max={runs} />
                ))}
              </div>
            ))}
          </section>
          {Object.keys(result.reactionOutcomes).length > 0 && (
            <section>
              <h3 className="font-medium">Reaction outcomes</h3>
              {Object.entries(result.reactionOutcomes).map(([id, n]) => (
                <BarRow key={id} label={id} value={n} max={runs * maxTurns} />
              ))}
            </section>
          )}
          {Object.keys(result.availabilityCounts).length > 0 && (
            <section>
              <h3 className="font-medium">Availability (end of run sample)</h3>
              {Object.entries(result.availabilityCounts).map(([id, counts]) => (
                <div key={id} className="mt-1 text-xs">
                  {actionName.get(id) ?? id}: available {counts.available}, risky{' '}
                  {counts.risky}, unavailable {counts.unavailable}
                </div>
              ))}
            </section>
          )}
          <section>
            <h3 className="font-medium">Gated action unlock rate</h3>
            {Object.entries(result.unlockCounts).map(([id, n]) => (
              <BarRow
                key={id}
                label={actionName.get(id) ?? id}
                value={n}
                max={runs}
              />
            ))}
          </section>
        </div>
      )}
      </PageScroll>
    </PageLayout>
  )
}

function BarRow({
  label,
  value,
  max,
}: {
  label: string
  value: number
  max: number
}) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="w-28 shrink-0 truncate text-xs">{label}</span>
      <div className="h-2 flex-1 rounded bg-panel-elevated">
        <div
          className="h-2 rounded bg-accent"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      <span className="w-8 text-right text-xs">{value}</span>
    </div>
  )
}