import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { buildDialogueBranchGroups, findCoverageGaps } from './branchModel'
import { populateDialogueGaps } from './populateBranches'

describe('dialogue branches', () => {
  it('starter has no perform coverage gaps after population', () => {
    const project = createStarterProject()
    const gaps = findCoverageGaps(project).filter((g) => g.role === 'perform')
    expect(gaps.length).toBe(0)
  })

  it('builds branch groups from templates', () => {
    const project = createStarterProject()
    const groups = buildDialogueBranchGroups(project)
    expect(groups.some((g) => g.role === 'perform')).toBe(true)
    expect(groups.some((g) => g.role === 'respond')).toBe(true)
    const respond = groups.find((g) => g.role === 'respond')
    expect(respond?.tree.length).toBeGreaterThan(0)
    const reactionBranchCount = groups.reduce(
      (n, g) =>
        n +
        g.tree.reduce(
          (m, t) =>
            m + t.reactions.filter((r) => r.reaction !== 'any').length,
          0,
        ),
      0,
    )
    expect(reactionBranchCount).toBeGreaterThan(20)
    expect(project.dialogueTemplates.filter((d) => !d.isFallback).length).toBeGreaterThan(
      120,
    )
  })

  it('populate adds missing respond slots', () => {
    const project = createStarterProject()
    const trimmed = {
      ...project,
      dialogueTemplates: project.dialogueTemplates.filter(
        (d) => d.lineRole !== 'respond',
      ),
    }
    const added = populateDialogueGaps(trimmed)
    expect(added.length).toBeGreaterThan(0)
  })
})