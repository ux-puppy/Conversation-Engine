import { newId } from '../schema/ids'
import type { DialogueTemplate, OutcomeTier, Project } from '../schema/entities'
import { STARTER_IDS } from '../persistence/starterIds'
import { findCoverageGaps } from './branchModel'
import { populateDeepBranches } from './deepPopulation'

const TIER_LINES: Record<OutcomeTier, { perform: string; respond: string }> = {
  negative: {
    perform: '{target_name}… this is awkward.',
    respond: '…Okay.',
  },
  neutral: {
    perform: '{target_name}, about this—',
    respond: 'I see.',
  },
  positive: {
    perform: '{target_name}, I wanted to say this properly.',
    respond: 'That works for me.',
  },
  very_positive: {
    perform: '{target_name}, this feels like a good moment.',
    respond: 'I love where this is going.',
  },
}

const ACTION_FLAVOR: Record<string, Partial<Record<OutcomeTier, string>>> = {
  default: {},
}

function flavorLine(
  actionId: string,
  actionName: string,
  role: 'perform' | 'respond',
  tier: OutcomeTier,
): string {
  const custom = ACTION_FLAVOR[actionId]?.[tier]
  if (custom) return custom
  const base = TIER_LINES[tier][role]
  if (role === 'perform') {
    return base.replace('this', actionName.toLowerCase())
  }
  return base
}

export function createVariantTemplate(
  project: Project,
  opts: {
    role: 'perform' | 'respond'
    actionId?: string
    respondsToActionId?: string
    tier?: OutcomeTier
    reactionOutcome?: string
    text: string
    variantLabel?: string
    branchSlotId?: string
  },
): DialogueTemplate {
  const sortOrder = project.dialogueTemplates.length
  const tier = opts.tier
  const slot =
    opts.branchSlotId ??
    (opts.role === 'perform'
      ? `perf:${opts.actionId}:${tier ?? 'any'}:${opts.reactionOutcome ?? 'any'}:plain`
      : `resp:${opts.respondsToActionId}:${opts.actionId ?? 'any'}:${tier ?? 'any'}:${opts.reactionOutcome ?? 'any'}:plain`)

  return {
    id: newId('dlg'),
    text: opts.text,
    actionId: opts.role === 'perform' ? opts.actionId : opts.actionId,
    respondsToActionId:
      opts.role === 'respond' ? opts.respondsToActionId : undefined,
    outcomeTier: tier,
    lineRole: opts.role,
    reactionOutcome: opts.reactionOutcome,
    branchSlotId: slot,
    variantLabel: opts.variantLabel,
    tags: [],
    enabled: true,
    sortOrder,
    isFallback: false,
  }
}

/** Adds perform/respond lines for every interaction × outcome tier that is missing. */
export function populateDialogueGaps(project: Project): DialogueTemplate[] {
  const added: DialogueTemplate[] = []
  const existingIds = new Set(project.dialogueTemplates.map((d) => d.id))

  for (const gap of findCoverageGaps(project)) {
    const action = project.actions.find((a) => a.id === gap.actionId)
    if (!action) continue
    const text = flavorLine(
      gap.actionId,
      action.name,
      gap.role,
      gap.tier,
    )
    const t = createVariantTemplate(project, {
      role: gap.role,
      actionId: gap.role === 'perform' ? gap.actionId : undefined,
      respondsToActionId: gap.role === 'respond' ? gap.actionId : undefined,
      tier: gap.tier,
      text,
      variantLabel: `${gap.tier} (auto)`,
      branchSlotId:
        gap.role === 'perform'
          ? `perf:${gap.actionId}:${gap.tier}:any:plain`
          : `resp:${gap.actionId}:any:${gap.tier}:any:plain`,
    })
    if (!existingIds.has(t.id)) {
      added.push(t)
      existingIds.add(t.id)
    }
  }
  return added
}

const REACTION_EXTRAS: {
  actionId: string
  role: 'perform' | 'respond'
  reactionOutcome: string
  lines: Record<OutcomeTier, string>
}[] = [
  {
    actionId: STARTER_IDS.actionCompliment,
    role: 'perform',
    reactionOutcome: 'negative',
    lines: {
      negative: 'Sorry if that came out wrong, {target_name}.',
      neutral: 'I did not mean to sound odd—',
      positive: 'I hope that landed okay.',
      very_positive: 'I really meant that, {target_name}.',
    },
  },
  {
    actionId: STARTER_IDS.actionFlirt,
    role: 'respond',
    reactionOutcome: 'negative',
    lines: {
      negative: 'Let us keep it friendly, okay?',
      neutral: 'You are sweet, but slow down.',
      positive: 'You are bold—I kind of like that.',
      very_positive: 'Keep talking like that.',
    },
  },
  {
    actionId: STARTER_IDS.actionShareFeeling,
    role: 'respond',
    reactionOutcome: 'positive',
    lines: {
      negative: 'Thanks for trusting me with that.',
      neutral: 'I am listening.',
      positive: 'That means a lot—thank you.',
      very_positive: 'I am really glad you told me.',
    },
  },
]

export function populateReactionBranches(project: Project): DialogueTemplate[] {
  const added: DialogueTemplate[] = []
  const tiers: OutcomeTier[] = [
    'negative',
    'neutral',
    'positive',
    'very_positive',
  ]

  for (const spec of REACTION_EXTRAS) {
    const action = project.actions.find((a) => a.id === spec.actionId)
    if (!action) continue
    for (const tier of tiers) {
      const exists = project.dialogueTemplates.some(
        (d) =>
          d.actionId === (spec.role === 'perform' ? spec.actionId : undefined) &&
          (spec.role === 'respond'
            ? d.respondsToActionId === spec.actionId
            : d.actionId === spec.actionId) &&
          (d.lineRole ?? 'perform') === spec.role &&
          d.outcomeTier === tier &&
          d.reactionOutcome === spec.reactionOutcome,
      )
      if (exists) continue
      const t = createVariantTemplate(project, {
        role: spec.role,
        actionId: spec.role === 'perform' ? spec.actionId : undefined,
        respondsToActionId: spec.role === 'respond' ? spec.actionId : undefined,
        tier,
        reactionOutcome: spec.reactionOutcome,
        text: spec.lines[tier],
        variantLabel: `Reaction: ${spec.reactionOutcome}`,
        branchSlotId:
          spec.role === 'perform'
            ? `perf:${spec.actionId}:${tier}:${spec.reactionOutcome}:plain`
            : `resp:${spec.actionId}:any:${tier}:${spec.reactionOutcome}:plain`,
      })
      added.push(t)
    }
  }
  return added
}

export function mergeDialoguePopulation(
  project: Project,
  opts: { gaps?: boolean; reactions?: boolean; deep?: boolean },
): Project {
  let working = project
  const next = [...project.dialogueTemplates]
  if (opts.gaps !== false) {
    const gapLines = populateDialogueGaps(working)
    next.push(...gapLines)
    working = { ...working, dialogueTemplates: next }
  }
  if (opts.reactions !== false) {
    next.push(...populateReactionBranches(working))
    working = { ...working, dialogueTemplates: next }
  }
  if (opts.deep !== false) {
    next.push(...populateDeepBranches(working))
  }
  const fallbacks = next.filter((d) => d.isFallback)
  const body = next.filter((d) => !d.isFallback)
  return {
    ...project,
    dialogueTemplates: [
      ...body,
      ...(fallbacks.length
        ? fallbacks
        : [
            {
              id: newId('dlg'),
              text: '{target_name}, interesting…',
              lineRole: 'perform' as const,
              tags: [],
              enabled: true,
              sortOrder: body.length,
              isFallback: true,
            },
            {
              id: newId('dlg'),
              text: 'Mm. I see.',
              lineRole: 'respond' as const,
              tags: [],
              enabled: true,
              sortOrder: body.length + 1,
              isFallback: true,
            },
          ]),
    ],
    updatedAt: new Date().toISOString(),
  }
}