import type { DialogueTemplate, OutcomeTier, Project } from '../schema/entities'
import { conditionIsEmpty } from '../lib/conditionTree'

export type DialogueBranchSlot = {
  slotId: string
  role: 'perform' | 'respond'
  actionId?: string
  respondsToActionId?: string
  speakerActionId?: string
  outcomeTier?: OutcomeTier
  reactionOutcome?: string
  variants: DialogueTemplate[]
}

export type DialogueBranchGroup = {
  id: string
  title: string
  role: 'perform' | 'respond'
  triggerActionId?: string
  slots: DialogueBranchSlot[]
  /** Nested view: tier → reaction → branch leaves → variants */
  tree: DialogueBranchTierNode[]
}

export type DialogueBranchLeaf = {
  slotId: string
  label: string
  speakerActionId?: string
  hasConditions: boolean
  variants: DialogueTemplate[]
}

export type DialogueBranchReactionNode = {
  reaction: string
  branches: DialogueBranchLeaf[]
}

export type DialogueBranchTierNode = {
  tier: OutcomeTier | 'any'
  reactions: DialogueBranchReactionNode[]
}

const TIER_ORDER: (OutcomeTier | 'any')[] = [
  'negative',
  'neutral',
  'positive',
  'very_positive',
  'any',
]

const REACTION_ORDER = ['negative', 'neutral', 'mixed', 'positive', 'any'] as const

export function branchSlotIdForTemplate(t: DialogueTemplate): string {
  if (t.branchSlotId) return t.branchSlotId
  const role = t.lineRole ?? 'perform'
  const tier = t.outcomeTier ?? 'any'
  const reaction = t.reactionOutcome ?? 'any'
  const hasCond =
    t.conditions && !conditionIsEmpty(t.conditions) ? 'cond' : 'plain'
  if (role === 'perform') {
    return `perf:${t.actionId ?? 'any'}:${tier}:${reaction}:${hasCond}`
  }
  return `resp:${t.respondsToActionId ?? 'any'}:${t.actionId ?? 'any'}:${tier}:${reaction}:${hasCond}`
}

function leafLabel(
  slot: DialogueBranchSlot,
  project: Project,
): string {
  const hasCond = slot.variants.some(
    (v) => v.conditions && !conditionIsEmpty(v.conditions),
  )
  if (hasCond) return 'Conditional branch'
  if (slot.role === 'respond' && slot.speakerActionId) {
    const name =
      project.actions.find((a) => a.id === slot.speakerActionId)?.name ??
      'NPC move'
    return `NPC speaks · ${name}`
  }
  if (slot.role === 'respond' && !slot.speakerActionId) {
    return 'Generic reply'
  }
  return 'Delivery lines'
}

export function nestSlotsIntoTree(
  slots: DialogueBranchSlot[],
  project: Project,
): DialogueBranchTierNode[] {
  const byTier = new Map<string, DialogueBranchSlot[]>()
  for (const slot of slots) {
    const tier = slot.outcomeTier ?? 'any'
    const list = byTier.get(tier) ?? []
    list.push(slot)
    byTier.set(tier, list)
  }

  const tree: DialogueBranchTierNode[] = []
  for (const tier of TIER_ORDER) {
    const tierSlots = byTier.get(tier)
    if (!tierSlots?.length) continue

    const byReaction = new Map<string, DialogueBranchSlot[]>()
    for (const slot of tierSlots) {
      const reaction = slot.reactionOutcome ?? 'any'
      const list = byReaction.get(reaction) ?? []
      list.push(slot)
      byReaction.set(reaction, list)
    }

    const reactions: DialogueBranchReactionNode[] = []
    for (const reaction of REACTION_ORDER) {
      const reactionSlots = byReaction.get(reaction)
      if (!reactionSlots?.length) continue
      reactionSlots.sort((a, b) => a.slotId.localeCompare(b.slotId))
      reactions.push({
        reaction,
        branches: reactionSlots.map((slot) => ({
          slotId: slot.slotId,
          label: leafLabel(slot, project),
          speakerActionId: slot.speakerActionId,
          hasConditions: slot.variants.some(
            (v) => v.conditions && !conditionIsEmpty(v.conditions),
          ),
          variants: slot.variants,
        })),
      })
    }

    if (reactions.length) {
      tree.push({ tier, reactions })
    }
  }
  return tree
}

export function buildDialogueBranchGroups(project: Project): DialogueBranchGroup[] {
  const templates = project.dialogueTemplates.filter((t) => !t.isFallback)
  const perform = templates.filter((t) => (t.lineRole ?? 'perform') === 'perform')
  const respond = templates.filter((t) => t.lineRole === 'respond')

  const actionName = (id?: string) =>
    id ? (project.actions.find((a) => a.id === id)?.name ?? id) : 'Any interaction'

  const slotMap = new Map<string, DialogueBranchSlot>()

  const addToSlot = (t: DialogueTemplate) => {
    const role = t.lineRole ?? 'perform'
    const slotId = branchSlotIdForTemplate(t)
    let slot = slotMap.get(slotId)
    if (!slot) {
      slot = {
        slotId,
        role,
        actionId: role === 'perform' ? t.actionId : undefined,
        respondsToActionId: role === 'respond' ? t.respondsToActionId : undefined,
        speakerActionId: role === 'respond' ? t.actionId : undefined,
        outcomeTier: t.outcomeTier,
        reactionOutcome: t.reactionOutcome,
        variants: [],
      }
      slotMap.set(slotId, slot)
    }
    slot.variants.push(t)
  }

  for (const t of [...perform, ...respond]) addToSlot(t)

  const performGroups = new Map<string, DialogueBranchSlot[]>()
  const respondGroups = new Map<string, DialogueBranchSlot[]>()

  for (const slot of slotMap.values()) {
    if (slot.role === 'perform') {
      const key = slot.actionId ?? '__any__'
      const list = performGroups.get(key) ?? []
      list.push(slot)
      performGroups.set(key, list)
    } else {
      const key = slot.respondsToActionId ?? '__any__'
      const list = respondGroups.get(key) ?? []
      list.push(slot)
      respondGroups.set(key, list)
    }
  }

  const groups: DialogueBranchGroup[] = []

  for (const [actionId, slots] of [...performGroups.entries()].sort((a, b) =>
    actionName(a[0] === '__any__' ? undefined : a[0]).localeCompare(
      actionName(b[0] === '__any__' ? undefined : b[0]),
    ),
  )) {
    groups.push({
      id: `perform:${actionId}`,
      title: actionId === '__any__' ? 'Perform · any action' : `Perform · ${actionName(actionId)}`,
      role: 'perform',
      triggerActionId: actionId === '__any__' ? undefined : actionId,
      slots,
      tree: nestSlotsIntoTree(slots, project),
    })
  }

  for (const [triggerId, slots] of [...respondGroups.entries()].sort((a, b) =>
    actionName(a[0] === '__any__' ? undefined : a[0]).localeCompare(
      actionName(b[0] === '__any__' ? undefined : b[0]),
    ),
  )) {
    groups.push({
      id: `respond:${triggerId}`,
      title:
        triggerId === '__any__'
          ? 'Respond · any trigger'
          : `Respond · after ${actionName(triggerId)}`,
      role: 'respond',
      triggerActionId: triggerId === '__any__' ? undefined : triggerId,
      slots,
      tree: nestSlotsIntoTree(slots, project),
    })
  }

  return groups
}

export type CoverageGap = {
  role: 'perform' | 'respond'
  actionId: string
  tier: OutcomeTier
}

export function findCoverageGaps(project: Project): CoverageGap[] {
  const tiers: OutcomeTier[] = [
    'negative',
    'neutral',
    'positive',
    'very_positive',
  ]
  const gaps: CoverageGap[] = []
  const actions = project.actions.filter((a) => a.enabled && !a.endsConversation)

  for (const action of actions) {
    for (const tier of tiers) {
      const hasPerform = project.dialogueTemplates.some(
        (d) =>
          d.enabled &&
          !d.isFallback &&
          (d.lineRole ?? 'perform') === 'perform' &&
          d.actionId === action.id &&
          d.outcomeTier === tier,
      )
      if (!hasPerform) {
        gaps.push({ role: 'perform', actionId: action.id, tier })
      }

      const hasRespond = project.dialogueTemplates.some(
        (d) =>
          d.enabled &&
          !d.isFallback &&
          d.lineRole === 'respond' &&
          d.respondsToActionId === action.id &&
          d.outcomeTier === tier &&
          !d.actionId,
      )
      if (!hasRespond) {
        gaps.push({ role: 'respond', actionId: action.id, tier })
      }
    }
  }
  return gaps
}