const MAX_CHARS = 280

/** Normalize model output into a single spoken line. */
export function sanitizeLine(raw: string): string | null {
  let text = raw.trim()
  if (!text) return null

  text = text.replace(/^["'""]|["'""]$/g, '').trim()
  text = text.replace(/^[\s*\-•]+/, '')
  text = text.replace(/^\*+|\*+$/g, '').trim()

  const prefix = text.match(/^([A-Za-z][A-Za-z0-9' -]{0,40}):\s*/)
  if (prefix) text = text.slice(prefix[0].length).trim()

  text = text.replace(/\s+/g, ' ').trim()
  if (!text) return null

  if (text.length > MAX_CHARS) {
    const cut = text.slice(0, MAX_CHARS)
    const lastSpace = cut.lastIndexOf(' ')
    text = (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()
    if (!text.endsWith('…') && !text.endsWith('...')) text += '…'
  }

  return text || null
}