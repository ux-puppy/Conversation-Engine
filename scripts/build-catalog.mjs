/**
 * Merge content/master-library/fragments/*.json → catalog.json
 * Run: node scripts/build-catalog.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const frag = (name) =>
  JSON.parse(
    readFileSync(join(root, 'content/master-library/fragments', name), 'utf8'),
  )

const catalog = {
  version: 1,
  sections: {
    topics: frag('topics.json'),
    actions: frag('actions.json'),
    intentions: frag('intentions.json'),
    beats: frag('beats.json'),
    emotions: frag('emotions.json'),
    narrativeFlags: frag('narrativeFlags.json'),
    memories: frag('memories.json'),
    relationshipFlags: frag('relationshipFlags.json'),
    context: frag('context.json'),
    speakingStyles: frag('speakingStyles.json'),
    traits: frag('traits.json'),
    preferences: frag('preferences.json'),
    skills: frag('skills.json'),
  },
}

const out = join(root, 'content/master-library/catalog.json')
writeFileSync(out, JSON.stringify(catalog, null, 2))

const topics = catalog.sections.topics.groups.reduce((n, g) => n + g.items.length, 0)
const actions = catalog.sections.actions.groups.reduce((n, g) => n + g.items.length, 0)
const flags =
  catalog.sections.narrativeFlags.groups.reduce((n, g) => n + g.items.length, 0) +
  catalog.sections.beats.items.length

console.log('catalog.json', { topics, actions, narrativeFlagBullets: flags })