import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { runBatch } from './batch'

describe('runBatch', () => {
  it('is deterministic with deterministic mode', () => {
    const project = createStarterProject()
    project.settings.deterministicMode = true
    const a = runBatch({
      project: structuredClone(project),
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      runs: 5,
      maxTurns: 6,
      policy: 'random',
    })
    const b = runBatch({
      project: structuredClone(project),
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      runs: 5,
      maxTurns: 6,
      policy: 'random',
    })
    expect(a.avgTurns).toBe(b.avgTurns)
    expect(a.npcEndRate).toBe(b.npcEndRate)
    expect(a.relationshipDeltas).toEqual(b.relationshipDeltas)
  })
})