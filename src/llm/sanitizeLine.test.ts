import { describe, expect, it } from 'vitest'
import { sanitizeLine } from './sanitizeLine'

describe('sanitizeLine', () => {
  it('strips wrapping quotes and speaker prefix', () => {
    expect(sanitizeLine('"Hello there."')).toBe('Hello there.')
    expect(sanitizeLine("Riley: Sure, I can do that.")).toBe(
      'Sure, I can do that.',
    )
  })

  it('collapses whitespace', () => {
    expect(sanitizeLine('  Too   many   spaces  ')).toBe('Too many spaces')
  })

  it('returns null for empty', () => {
    expect(sanitizeLine('   ')).toBeNull()
    expect(sanitizeLine('""')).toBeNull()
  })
})