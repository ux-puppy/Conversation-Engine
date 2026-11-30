import type { TraitDefinition, Project } from '../../schema/entities'

type CategoryDefinition = Project['categories'][number]
type InterestDefinition = Project['interests'][number]
type PreferenceDefinition = Project['preferences'][number]
type SkillDefinition = Project['skills'][number]
type SkillCategoryDefinition = Project['skillCategories'][number]
import { loadMasterCatalog } from './loadCatalog'
import {
  buildDefaultSkillCategories,
  skillCategoryIdForName,
} from './buildSkillCategories'
import { catId, interestId, prefId, skillId, traitId } from './slug'
import { MASTER_IDS } from './MASTER_IDS'

export function buildTopicCategories(): CategoryDefinition[] {
  const catalog = loadMasterCatalog()
  return catalog.sections.topics.groups.map((g, i) => ({
    id: `${MASTER_IDS.catTopicsPrefix}${g.id}`,
    name: g.label,
    description: `Conversation topics: ${g.label}`,
    sortOrder: i,
  }))
}

export function buildActionCategories(): CategoryDefinition[] {
  const catalog = loadMasterCatalog()
  return [
    {
      id: MASTER_IDS.catSocial,
      name: 'Social',
      description: 'General conversational actions',
      sortOrder: 0,
    },
    ...catalog.sections.actions.groups.map((g, i) => ({
      id: catId(`action_${g.id}`),
      name: g.label,
      description: `Actions: ${g.label}`,
      sortOrder: i + 1,
    })),
  ]
}

export function buildInterests(
  topicCategories: CategoryDefinition[],
): InterestDefinition[] {
  const catalog = loadMasterCatalog()
  const catByGroupId = new Map(
    topicCategories.map((c) => [c.id.replace(MASTER_IDS.catTopicsPrefix, ''), c.id]),
  )
  const out: InterestDefinition[] = []
  let sort = 0
  for (const g of catalog.sections.topics.groups) {
    const categoryId = catByGroupId.get(g.id) ?? `${MASTER_IDS.catTopicsPrefix}${g.id}`
    for (const name of g.items) {
      out.push({
        id: interestId(name),
        name,
        description: `Topic: ${name}`,
        categoryId,
        tags: [g.id, 'topic'],
        enabled: true,
        sortOrder: sort++,
      })
    }
  }
  return out
}

export function buildTraits(): TraitDefinition[] {
  const catalog = loadMasterCatalog()
  const styles = catalog.sections.speakingStyles.items
  const names = new Set<string>([
    ...catalog.sections.traits.items,
    ...styles,
  ])
  return [...names].map((name, i) => ({
    id: traitId(name),
    name,
    description: `Personality / style: ${name}`,
    defaultStrength: 3,
    modifiers: [],
    enabled: true,
    sortOrder: i,
  }))
}

export function buildPreferences(): PreferenceDefinition[] {
  const catalog = loadMasterCatalog()
  return catalog.sections.preferences.items.map((name, i) => ({
    id: prefId(name),
    name,
    description: `Social preference: ${name}`,
    scaleMin: -3,
    scaleMax: 3,
    enabled: true,
    sortOrder: i,
  }))
}

export function buildSkillCategories(): SkillCategoryDefinition[] {
  return buildDefaultSkillCategories()
}

export function buildSkills(): SkillDefinition[] {
  const catalog = loadMasterCatalog()
  return catalog.sections.skills.items.map((name, i) => ({
    id: skillId(name),
    name,
    description: `Ability: ${name}`,
    categoryId: skillCategoryIdForName(name),
    scaleMin: 0,
    scaleMax: 5,
    enabled: true,
    sortOrder: i,
  }))
}