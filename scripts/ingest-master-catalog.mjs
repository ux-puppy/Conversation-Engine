/**
 * Parses content/master-library/master-catalog.md into catalog.json
 * Run: node scripts/ingest-master-catalog.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const mdPath = join(root, 'content/master-library/master-catalog.md')
const outPath = join(root, 'content/master-library/catalog.json')

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 60)
}

function emptyCatalog() {
  return {
    version: 1,
    sections: {
      topics: { groups: [] },
      actions: { groups: [] },
      intentions: { items: [] },
      beats: { items: [] },
      emotions: { groups: [] },
      narrativeFlags: { groups: [] },
      memories: { groups: [] },
      relationshipFlags: { groups: [] },
      context: { groups: [] },
      speakingStyles: { items: [] },
      dialogueVariations: { items: [] },
      deliveryModifiers: { items: [] },
      traits: { items: [] },
      preferences: { items: [] },
      skills: { items: [] },
    },
  }
}

function parseMarkdown(md) {
  const catalog = emptyCatalog()
  const lines = md.split(/\r?\n/)

  let section = null
  let groupLabel = null
  let groupId = null
  let groupItems = []
  let section14Sub = null

  const sectionKey = (title) => {
    const t = title.replace(/\*\*/g, '').trim().toLowerCase()
    if (t.startsWith('1.')) return 'topics'
    if (t.startsWith('2.')) return 'actions'
    if (t.startsWith('3.')) return 'intentions'
    if (t.startsWith('4.')) return 'beats'
    if (t.startsWith('6.')) return 'emotions'
    if (t.startsWith('8.')) return 'narrativeFlags'
    if (t.startsWith('9.')) return 'memories'
    if (t.startsWith('10.')) return 'relationshipFlags'
    if (t.startsWith('11.')) return 'context'
    if (t.startsWith('12.')) return 'speakingStylesSection'
    if (t.startsWith('14.')) return 'section14'
    return null
  }

  const flushGroup = () => {
    if (!section || groupItems.length === 0) {
      groupItems = []
      return
    }
    const payload = { id: groupId || slugify(groupLabel ?? 'group'), label: groupLabel ?? 'General', items: [...groupItems] }
    groupItems = []

    if (section === 'topics' || section === 'actions' || section === 'emotions') {
      catalog.sections[section].groups.push(payload)
    } else if (
      ['narrativeFlags', 'memories', 'relationshipFlags', 'context'].includes(
        section,
      )
    ) {
      catalog.sections[section].groups.push(payload)
    }
    groupLabel = null
    groupId = null
  }

  const pushFlat = (item) => {
    if (section === 'intentions' || section === 'beats') {
      catalog.sections[section].items.push(item)
    } else if (section === 'section14') {
      if (section14Sub === 'traits') catalog.sections.traits.items.push(item)
      else if (section14Sub === 'preferences')
        catalog.sections.preferences.items.push(item)
      else if (section14Sub === 'skills') catalog.sections.skills.items.push(item)
    } else if (section === 'speakingStylesSection') {
      if (section14Sub === 'styles')
        catalog.sections.speakingStyles.items.push(item)
      else if (section14Sub === 'variations')
        catalog.sections.dialogueVariations.items.push(item)
      else if (section14Sub === 'modifiers')
        catalog.sections.deliveryModifiers.items.push(item)
    }
  }

  for (const line of lines) {
    const h2 = line.match(/^##\s+\*?\*?(.+?)\*?\*?\s*$/i)
    if (h2) {
      flushGroup()
      section = sectionKey(h2[1])
      section14Sub = null
      continue
    }

    const h3 = line.match(/^###\s+\*?\*?(.+?)\*?\*?\s*$/i)
    if (h3) {
      flushGroup()
      const label = h3[1].replace(/\*\*/g, '').trim()
      groupLabel = label
      groupId = slugify(label)

      if (section === 'section14') {
        if (/personality traits/i.test(label)) section14Sub = 'traits'
        else if (/preference categories/i.test(label)) section14Sub = 'preferences'
        else if (/^skills$/i.test(label)) section14Sub = 'skills'
      } else if (section === 'speakingStylesSection') {
        if (/speaking styles/i.test(label)) section14Sub = 'styles'
        else if (/dialogue variations/i.test(label)) section14Sub = 'variations'
        else if (/delivery modifiers/i.test(label)) section14Sub = 'modifiers'
      }
      continue
    }

    const bullet = line.match(/^-\s+(.+)\s*$/)
    if (!bullet || !section) continue
    const item = bullet[1].replace(/\*\*/g, '').trim()
    if (!item) continue

    if (section === 'intentions' || section === 'beats') {
      pushFlat(item)
    } else if (section === 'section14' || section === 'speakingStylesSection') {
      pushFlat(item)
    } else if (groupLabel) {
      groupItems.push(item)
    }
  }
  flushGroup()

  return catalog
}

const md = readFileSync(mdPath, 'utf8')
const catalog = parseMarkdown(md)
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(catalog, null, 2))

const topics = catalog.sections.topics.groups.reduce((n, g) => n + g.items.length, 0)
const actions = catalog.sections.actions.groups.reduce(
  (n, g) => n + g.items.length,
  0,
)
const flags =
  catalog.sections.narrativeFlags.groups.reduce((n, g) => n + g.items.length, 0) +
  catalog.sections.beats.items.length

console.log('Wrote', outPath)
console.log({ topics, actions, beats: catalog.sections.beats.items.length, flags })