import { describe, expect, it } from 'vitest'
import { createLibraryV3Project } from './createLibraryV3Project'

describe('Library for V3 preset', () => {
  it('ships a coherent v18 planner sandbox', () => {
    const p = createLibraryV3Project()
    expect(p.name).toBe('Library for V3')
    expect(p.origin).toBe('library_v3')
    expect(p.dialogueActs.length).toBeGreaterThanOrEqual(14)
    expect(p.dialogueLines.length).toBeGreaterThanOrEqual(299)
    expect(p.characters.length).toBe(6)
    expect(p.characters.every((c) => c.ageBracketId && c.genderId)).toBe(true)
    const pasta = p.dialogueLines.find((l) => l.text.includes('burn the water'))
    expect(pasta?.dialogueActId).toBeTruthy()
    expect(p.interests.some((i) => i.tags.includes('games'))).toBe(true)
  })
})