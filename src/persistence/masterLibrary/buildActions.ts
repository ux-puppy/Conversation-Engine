import type { ActionDefinition } from '../../schema/entities'
import { narrativeEffects } from '../../lib/narrativeHelpers'
import { emptyConditionGroup } from '../../schema/conditions'
import { loadMasterCatalog } from './loadCatalog'
import { actionFamilyForGroup, intentionTagsFromName } from './actionFamilies'
import { actionId, catId, flagId } from './slug'
import { MASTER_IDS } from './MASTER_IDS'
import { isCorePlayableAction } from './corePlayableActions'

export function buildActions(): ActionDefinition[] {
  const catalog = loadMasterCatalog()
  const out: ActionDefinition[] = []
  let sort = 0

  for (const g of catalog.sections.actions.groups) {
    const family = actionFamilyForGroup(g.id)
    const categoryId = catId(`action_${g.id}`)

    for (const name of g.items) {
      const id = actionId(name)
      const intentionTags = intentionTagsFromName(name)
      const playable = isCorePlayableAction(name)
      const tags = [
        ...new Set([
          ...family.tags,
          g.id,
          ...intentionTags,
          ...(playable && family.initiative ? ['initiative'] : []),
          ...(playable && family.reactive ? ['reactive'] : []),
          ...(playable ? [] : ['catalog']),
        ]),
      ]

      const talkAbout =
        /talk about|discuss/i.test(name) ||
        name.toLowerCase() === 'bring up a previous memory'

      const narrative = narrativeEffects({
        addSessionFlags:
          family.sessionFlags?.map((f) => flagId(f)) ?? [],
        addRelationshipFlags:
          family.relationshipFlags?.map((f) => flagId(f)) ?? [],
      })

      out.push({
        id,
        name,
        description: `${g.label}: ${name}`,
        categoryId,
        tags,
        baseScore: family.baseScore,
        effects:
          name.toLowerCase() === 'say goodbye' || name.toLowerCase() === 'end politely'
            ? []
            : family.baseScore >= 4
              ? [{ who: 'relationship_ab', field: 'familiarity', delta: 2 }]
              : [],
        narrative,
        topicParam: talkAbout ? { source: 'interest' } : undefined,
        enabled: playable,
        sortOrder: sort++,
        eligibility:
          family.minFamiliarity != null
            ? {
                type: 'group',
                op: 'AND',
                children: [
                  {
                    type: 'leaf',
                    who: 'actor',
                    subject: 'familiarity',
                    comparator: 'gte',
                    value: family.minFamiliarity,
                  },
                ],
              }
            : emptyConditionGroup(),
        endsConversation:
          family.endsConversation ??
          /goodbye|end abruptly|end politely|leave without/.test(
            name.toLowerCase(),
          ),
      })
    }
  }

  out.unshift({
      id: 'action_talk_about',
      name: 'Talk about…',
      description: 'Pick an interest and set the conversation topic.',
      categoryId: MASTER_IDS.catSocial,
      tags: ['deep', 'initiative', 'topic'],
      baseScore: 3,
      topicParam: { source: 'interest' },
      effects: [{ who: 'relationship_ab', field: 'familiarity', delta: 2 }],
      narrative: narrativeEffects({}),
      enabled: true,
      sortOrder: 0,
      eligibility: emptyConditionGroup(),
      endsConversation: false,
    })

  return out.sort((a, b) => a.sortOrder - b.sortOrder).map((a, i) => ({
    ...a,
    sortOrder: i,
  }))
}