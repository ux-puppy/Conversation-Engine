import type { ConditionGroup } from '../schema/conditions'
import { emptyConditionGroup } from '../schema/conditions'
import {
  GREET_FAMILY_TAG,
  GREET_FLAT_TAG,
  GREET_WARM_TAG,
  mergeWarmMoodEligibility,
} from '../lib/moodFeeling'
import { narrativeEffects } from '../lib/narrativeHelpers'
import type { ActionDefinition, DialogueTemplate, Project } from '../schema/entities'
import { MASTER_IDS } from './masterLibrary/MASTER_IDS'
import { STARTER_IDS } from './starterProject'

const LEGACY_GREET_IDS = new Set([
  STARTER_IDS.actionGreet,
  MASTER_IDS.actionGreet,
  'action_say_hello',
  'action_greet',
])

export function isWarmGreetActionId(id: string): boolean {
  return (
    id === STARTER_IDS.actionGreetWarm || id === MASTER_IDS.actionGreetWarm
  )
}

export function isFlatGreetActionId(id: string): boolean {
  return (
    id === STARTER_IDS.actionGreetFlat ||
    id === MASTER_IDS.actionGreetFlat ||
    id === STARTER_IDS.actionGreet ||
    id === MASTER_IDS.actionGreet
  )
}

function patchFlatGreet(action: ActionDefinition): ActionDefinition {
  const tags = new Set([
    ...action.tags,
    'starting',
    'initiative',
    'social',
    GREET_FAMILY_TAG,
    GREET_FLAT_TAG,
  ])
  return {
    ...action,
    name: action.name.includes('flat')
      ? action.name
      : `Say hello (flat)`,
    description:
      'A muted hello when you are not feeling up to a warm opener.',
    tags: [...tags],
    baseScore: Math.min(action.baseScore, 2),
    effects: [
      { who: 'target', field: 'mood', delta: -2 },
      { who: 'target', field: 'happiness', delta: -3 },
      { who: 'actor', field: 'mood', delta: -1 },
      { who: 'relationship_ab', field: 'familiarity', delta: 1 },
    ],
  }
}

function createWarmFromFlat(
  flat: ActionDefinition,
  project: Project,
): ActionDefinition {
  const warmId =
    flat.id === MASTER_IDS.actionGreetFlat ||
    flat.id === MASTER_IDS.actionGreet ||
    flat.id === 'action_say_hello'
      ? MASTER_IDS.actionGreetWarm
      : STARTER_IDS.actionGreetWarm

  let eligibility: ConditionGroup = emptyConditionGroup()
  eligibility = mergeWarmMoodEligibility(eligibility, project)

  return {
    ...flat,
    id: warmId,
    name: 'Say hello warmly',
    description: 'A bright, genuine greeting (requires a decent mood).',
    tags: [
      ...new Set([
        ...flat.tags.filter((t) => t !== GREET_FLAT_TAG),
        GREET_FAMILY_TAG,
        GREET_WARM_TAG,
      ]),
    ],
    baseScore: 6,
    effects: [
      { who: 'target', field: 'mood', delta: 4 },
      { who: 'target', field: 'happiness', delta: 5 },
      { who: 'actor', field: 'mood', delta: 2 },
      { who: 'actor', field: 'happiness', delta: 3 },
      { who: 'relationship_ab', field: 'familiarity', delta: 4 },
    ],
    narrative: flat.narrative ?? narrativeEffects({}),
    eligibility,
    endsConversation: false,
    enabled: flat.enabled,
    sortOrder: flat.sortOrder - 0.5,
    categoryId: flat.categoryId,
  }
}

function performLines(
  warm: boolean,
  masterStyle: boolean,
): [string, string, string, string] {
  if (warm) {
    return masterStyle
      ? [
          'Oh—hi, {target_name}.',
          'Hey, {target_name}! Good to see you.',
          'Hi there, {target_name}.',
          "{target_name}! I've been hoping to run into you.",
        ]
      : [
          'Oh—hello, {target_name}.',
          'Hey, {target_name}! Good to see you.',
          "Hi there, {target_name}. Lovely day, isn't it?",
          "{target_name}! I've been hoping to run into you.",
        ]
  }
  return masterStyle
    ? [
        '…Hi.',
        'Hey. {target_name}.',
        'Oh—hello, I guess.',
        'Hi, {target_name}. Sorry, long day.',
      ]
    : [
        '…Hey.',
        'Hi, {target_name}.',
        'Oh—hello.',
        'Hey. Uh—nice to see you, {target_name}.',
      ]
}

function ensureDialoguePair(
  templates: DialogueTemplate[],
  flatId: string,
  warmId: string,
  masterStyle: boolean,
): DialogueTemplate[] {
  const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
  let updated = [...templates]

  for (const warm of [false, true]) {
    const actionId = warm ? warmId : flatId
    const hasPerform = updated.some(
      (t) =>
        t.actionId === actionId && (t.lineRole ?? 'perform') === 'perform',
    )
    if (hasPerform) {
      const lines = performLines(warm, masterStyle)
      updated = updated.map((t) => {
        if (
          t.actionId === actionId &&
          (t.lineRole ?? 'perform') === 'perform'
        ) {
          const idx = tiers.indexOf(t.outcomeTier ?? 'neutral')
          return {
            ...t,
            text: lines[idx] ?? lines[1]!,
            tags: [
              ...new Set([
                ...t.tags,
                warm ? GREET_WARM_TAG : GREET_FLAT_TAG,
              ]),
            ],
          }
        }
        return t
      })
      continue
    }
    const lines = performLines(warm, masterStyle)
    let sort = Math.max(0, ...updated.map((t) => t.sortOrder ?? 0)) + 1
    for (const tier of tiers) {
      const idx = tiers.indexOf(tier)
      updated.push({
        id: `dlg_${actionId}_${tier}`,
        text: lines[idx] ?? lines[1]!,
        actionId,
        outcomeTier: tier,
        lineRole: 'perform',
        tags: [
          warm ? GREET_WARM_TAG : GREET_FLAT_TAG,
          'starting',
          'social',
        ],
        enabled: true,
        sortOrder: sort++,
      })
    }
  }

  return updated
}

/** Split legacy single hello into flat + warm mood-gated variants. Idempotent. */
export function applyGreetMoodVariants(project: Project): Project {
  const hasWarm = project.actions.some(
    (a) =>
      a.id === MASTER_IDS.actionGreetWarm ||
      a.id === STARTER_IDS.actionGreetWarm,
  )
  if (hasWarm) {
    return {
      ...project,
      settings: {
        ...project.settings,
        moodThresholds: {
          warmGreeting: project.settings.moodThresholds?.warmGreeting ?? 15,
        },
      },
    }
  }

  const legacyIdx = project.actions.findIndex((a) =>
    LEGACY_GREET_IDS.has(a.id),
  )
  if (legacyIdx < 0) return project

  const legacy = project.actions[legacyIdx]!
  const masterStyle =
    legacy.id === MASTER_IDS.actionGreet || legacy.id === 'action_say_hello'
  const flatId = masterStyle
    ? MASTER_IDS.actionGreetFlat
    : STARTER_IDS.actionGreetFlat

  const flat = patchFlatGreet({
    ...legacy,
    id: flatId,
  })
  const warm = createWarmFromFlat(flat, project)

  const actions = [...project.actions]
  actions[legacyIdx] = flat
  actions.push(warm)

  const dialogueTemplates = ensureDialoguePair(
    project.dialogueTemplates,
    flatId,
    warm.id,
    masterStyle,
  )

  return {
    ...project,
    actions,
    dialogueTemplates,
    settings: {
      ...project.settings,
      moodThresholds: {
        warmGreeting: project.settings.moodThresholds?.warmGreeting ?? 15,
      },
    },
  }
}