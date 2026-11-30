import type { RuleDefinition } from '../../schema/entities'
import { memoryCapture } from '../../lib/narrativeHelpers'
import { emptyConditionGroup } from '../../schema/conditions'
import { loadMasterCatalog } from './loadCatalog'
import { ruleId, flagId } from './slug'
import { MASTER_IDS } from './MASTER_IDS'

export function buildRules(): RuleDefinition[] {
  const catalog = loadMasterCatalog()
  const rules: RuleDefinition[] = []
  let priority = 0

  rules.push({
    id: ruleId('warm_greeting_bonus'),
    name: 'Warm trait boosts greetings',
    scope: 'turn',
    priority: priority++,
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trait',
          refId: MASTER_IDS.traitWarm,
          comparator: 'gte',
          value: 3,
        },
      ],
    },
    scoreModifiers: [{ component: 'traitRuleModifiers', amount: 2 }],
    effects: [],
    enabled: true,
  })

  rules.push({
    id: ruleId('shy_low_energy'),
    name: 'Shy actor in low social battery',
    scope: 'turn',
    priority: priority++,
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trait',
          refId: MASTER_IDS.traitShy,
          comparator: 'gte',
          value: 3,
        },
        {
          type: 'leaf',
          who: 'actor',
          subject: 'socialBattery',
          comparator: 'lt',
          value: 40,
        },
      ],
    },
    scoreModifiers: [{ component: 'emotionalState', amount: -2 }],
    effects: [],
    enabled: true,
  })

  rules.push({
    id: ruleId('high_trust_disclosure'),
    name: 'High trust enables deeper sharing',
    scope: 'turn',
    priority: priority++,
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trust',
          comparator: 'gte',
          value: 50,
        },
      ],
    },
    scoreModifiers: [{ component: 'relationshipContext', amount: 3 }],
    effects: [],
    enabled: true,
  })

  rules.push({
    id: ruleId('block_romance_low_familiarity'),
    name: 'Block heavy romance when unfamiliar',
    scope: 'eligibility',
    priority: priority++,
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'familiarity',
          comparator: 'lt',
          value: 20,
        },
      ],
    },
    scoreModifiers: [],
    effects: [],
    enabled: true,
  })

  for (const g of catalog.sections.memories.groups) {
    for (const name of g.items.slice(0, 5)) {
      rules.push({
        id: ruleId(`memory_${name}`),
        name: `Remember: ${name}`,
        scope: 'memory',
        priority: priority++,
        conditions: emptyConditionGroup(),
        scoreModifiers: [],
        effects: [],
        enabled: true,
        memoryCapture: memoryCapture({
          eventType: name,
          contentTemplate: `{actor_name} and {target_name}: ${name} ({topic}).`,
          importance: g.id.includes('emotional') ? 7 : 5,
          sentiment: g.id.includes('emotional') ? 1 : 0,
          tiers: ['positive', 'very_positive'],
          owner: 'both',
        }),
      })
    }
  }

  rules.push({
    id: ruleId('session_flag_greeting'),
    name: 'Bonus after successful greeting flag',
    scope: 'turn',
    priority: priority++,
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'sessionFlag',
          refId: flagId('Greeting exchanged'),
          comparator: 'has',
          value: true,
        },
      ],
    },
    scoreModifiers: [{ component: 'ruleModifiers', amount: 2 }],
    effects: [],
    enabled: true,
  })

  return rules
}