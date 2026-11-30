import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../../persistence/starterProject'
import {
  getCharacterAboveBaselineHighlights,
  getCharacterBelowBaselineHighlights,
  getCharacterOutlierGroups,
} from './characterCardStats'

describe('getCharacterAboveBaselineHighlights', () => {
  it('includes traits above default strength and positive interests', () => {
    const project = createStarterProject()
    const alex = project.characters.find((c) => c.name === 'Alex')!
    const highlights = getCharacterAboveBaselineHighlights(alex, project)
    expect(highlights.some((h) => h.kind === 'trait')).toBe(true)
    expect(highlights.some((h) => h.kind === 'interest' && h.delta > 0)).toBe(
      true,
    )
  })

  it('includes traits below default strength when present', () => {
    const project = createStarterProject()
    const alex = project.characters.find((c) => c.name === 'Alex')!
    const traitId = project.traits[0]!.id
    const patched: typeof alex = {
      ...alex,
      traitAssignments: alex.traitAssignments.map((t) =>
        t.traitId === traitId ? { ...t, strength: 1 } : t,
      ),
    }
    const highlights = getCharacterBelowBaselineHighlights(patched, project)
    expect(highlights.some((h) => h.kind === 'trait' && h.delta < 0)).toBe(true)
  })

  it('groups outliers by data type', () => {
    const project = createStarterProject()
    const alex = project.characters.find((c) => c.name === 'Alex')!
    const groups = getCharacterOutlierGroups(alex, project)
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.every((g) => g.items.length > 0)).toBe(true)
    const kinds = new Set(groups.map((g) => g.kind))
    expect(kinds.has('trait') || kinds.has('interest')).toBe(true)
  })
})