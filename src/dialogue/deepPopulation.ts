import { STARTER_IDS } from '../persistence/starterIds'
import type { ConditionNode } from '../schema/conditions'
import type { DialogueTemplate, OutcomeTier, Project } from '../schema/entities'
import { branchSlotIdForTemplate } from './branchModel'
import { createVariantTemplate } from './populateBranches'

const TIERS: OutcomeTier[] = [
  'negative',
  'neutral',
  'positive',
  'very_positive',
]

const REACTIONS = ['negative', 'neutral', 'mixed', 'positive'] as const

type Reaction = (typeof REACTIONS)[number]

function slotId(
  role: 'perform' | 'respond',
  parts: {
    actionId?: string
    respondsTo?: string
    speakerId?: string
    tier: OutcomeTier
    reaction?: string
    cond?: boolean
  },
): string {
  const reaction = parts.reaction ?? 'any'
  const cond = parts.cond ? 'cond' : 'plain'
  if (role === 'perform') {
    return `perf:${parts.actionId ?? 'any'}:${parts.tier}:${reaction}:${cond}`
  }
  return `resp:${parts.respondsTo ?? 'any'}:${parts.speakerId ?? 'any'}:${parts.tier}:${reaction}:${cond}`
}

function hasInSlot(
  project: Project,
  slotIdVal: string,
  text: string,
): boolean {
  return project.dialogueTemplates.some(
    (d) =>
      branchSlotIdForTemplate(d) === slotIdVal &&
      d.text.trim() === text.trim() &&
      !d.isFallback,
  )
}

function pushTemplate(
  project: Project,
  batch: DialogueTemplate[],
  spec: Parameters<typeof createVariantTemplate>[1] & {
    conditions?: ConditionNode
  },
): void {
  const sid =
    spec.branchSlotId ??
    (spec.role === 'perform'
      ? slotId('perform', {
          actionId: spec.actionId,
          tier: spec.tier!,
          reaction: spec.reactionOutcome,
          cond: !!spec.conditions,
        })
      : slotId('respond', {
          respondsTo: spec.respondsToActionId,
          speakerId: spec.actionId,
          tier: spec.tier!,
          reaction: spec.reactionOutcome,
          cond: !!spec.conditions,
        }))
  if (hasInSlot(project, sid, spec.text)) return
  const t = createVariantTemplate(project, { ...spec, branchSlotId: sid })
  if (spec.conditions) t.conditions = spec.conditions
  batch.push(t)
}

/** Extra delivery + reply lines, reaction branches, conditionals, and NPC pairings. */
export function populateDeepBranches(project: Project): DialogueTemplate[] {
  const added: DialogueTemplate[] = []
  const actions = project.actions.filter((a) => a.enabled && !a.endsConversation)

  for (const action of actions) {
    appendPerformExtras(project, added, action.id, action.name, action.tags)
    appendRespondExtras(project, added, action.id, action.name)
    appendReactionRespondMatrix(project, added, action.id, action.name)
  }

  appendStarterConditionals(project, added)
  appendStarterNpcPairs(project, added)
  appendPerformAlternates(project, added)

  return added
}

function appendPerformAlternates(project: Project, batch: DialogueTemplate[]) {
  const byAction = new Map<string, DialogueTemplate[]>()
  for (const d of project.dialogueTemplates) {
    if ((d.lineRole ?? 'perform') !== 'perform' || d.isFallback || !d.actionId)
      continue
    const list = byAction.get(d.actionId) ?? []
    list.push(d)
    byAction.set(d.actionId, list)
  }
  for (const [actionId, lines] of byAction) {
    const action = project.actions.find((a) => a.id === actionId)
    if (!action) continue
    for (const tier of TIERS) {
      const tierLines = lines.filter((l) => l.outcomeTier === tier)
      if (tierLines.length >= 3) continue
      const extras = performAltLines(actionId, action.name, tier)
      for (let i = 0; i < extras.length && tierLines.length + i < 3; i++) {
        pushTemplate(project, batch, {
          role: 'perform',
          actionId,
          tier,
          text: extras[i]!,
          variantLabel: `Alt delivery ${tierLines.length + i + 1}`,
          branchSlotId: slotId('perform', { actionId, tier }),
        })
      }
    }
  }
}

function performAltLines(
  actionId: string,
  name: string,
  tier: OutcomeTier,
): string[] {
  const bank = PERFORM_ALT_BANK[actionId]
  if (bank?.[tier]?.length) return bank[tier]
  const verb = name.toLowerCase()
  const tone =
    tier === 'negative'
      ? 'That did not land how I hoped.'
      : tier === 'neutral'
        ? `About this—${verb}.`
        : tier === 'positive'
          ? `{target_name}, I wanted to get this ${verb} right.`
          : `{target_name}—this is the best version of me trying to ${verb}.`
  return [
    tone,
    tier === 'very_positive'
      ? `Honestly? ${name} is exactly what I needed to say to you.`
      : `Let me try that again—${verb}, with you here.`,
  ]
}

const PERFORM_ALT_BANK: Record<
  string,
  Partial<Record<OutcomeTier, string[]>>
> = {
  [STARTER_IDS.actionCompliment]: {
    neutral: [
      'You have this calm confidence today.',
      'I noticed something kind you did earlier.',
    ],
    positive: [
      'People underestimate how thoughtful you are.',
      'You make difficult things look easy.',
    ],
    very_positive: [
      'I mean this—you elevate every room you walk into.',
      'I hope you hear how sincere that was.',
    ],
  },
  [STARTER_IDS.actionJoke]: {
    negative: [
      '…I will pretend that was on purpose.',
      'Tough crowd. Worth a shot though.',
    ],
    neutral: [
      'I have a backup joke if this one flops.',
      'Humour check—still friends?',
    ],
    very_positive: [
      'I saved the good one for you, {target_name}.',
      'Your laugh is half the punchline.',
    ],
  },
  [STARTER_IDS.actionFlirt]: {
    negative: [
      'I will dial it back—still glad we are talking.',
      'Too much? Fair. I can slow down.',
    ],
    positive: [
      'You caught me smiling again.',
      'I like the way you lean in when I talk.',
    ],
    very_positive: [
      'If you keep looking at me like that, I will lose my train of thought.',
      'Consider this my official confession: you are distracting.',
    ],
  },
  [STARTER_IDS.actionShareFeeling]: {
    negative: [
      'This is harder to say than I thought.',
      'I am not sure I am ready—but I will try.',
    ],
    positive: [
      'You make it easier to be honest.',
      'I trust you with the messy parts too.',
    ],
    very_positive: [
      'You are the first person I wanted to tell.',
      'Saying this out loud feels lighter already.',
    ],
  },
  [STARTER_IDS.actionTalkAbout]: {
    positive: [
      'I keep circling back to {topic} in my head.',
      '{topic} is unfairly interesting today.',
    ],
    very_positive: [
      'We could riff on {topic} until closing time.',
      '{topic} with you beats scrolling any feed.',
    ],
  },
}

function appendPerformExtras(
  project: Project,
  batch: DialogueTemplate[],
  actionId: string,
  name: string,
  tags: string[],
) {
  const reactLines = PERFORM_REACTION_BANK[actionId]
  if (!reactLines) return
  for (const reaction of REACTIONS) {
    const tierMap = reactLines[reaction]
    if (!tierMap) continue
    for (const tier of TIERS) {
      const text = tierMap[tier]
      if (!text) continue
      pushTemplate(project, batch, {
        role: 'perform',
        actionId,
        tier,
        reactionOutcome: reaction,
        text,
        variantLabel: `After ${reaction} read`,
        branchSlotId: slotId('perform', {
          actionId,
          tier,
          reaction,
        }),
      })
    }
  }

  if (tags.includes('playful') || tags.includes('social')) {
    for (const tier of TIERS) {
      const text = GENERIC_REACT_PERFORM[tier]
      pushTemplate(project, batch, {
        role: 'perform',
        actionId,
        tier,
        reactionOutcome: 'mixed',
        text: text.replaceAll('{move}', name.toLowerCase()),
        variantLabel: 'Mixed read',
        branchSlotId: slotId('perform', {
          actionId,
          tier,
          reaction: 'mixed',
        }),
      })
    }
  }
}

const GENERIC_REACT_PERFORM: Record<OutcomeTier, string> = {
  negative: 'I can tell that {move} missed—let me recalibrate.',
  neutral: 'Hard to read your face after I {move}.',
  positive: 'I think that {move} landed okay?',
  very_positive: 'Your reaction to my {move} is making my day.',
}

type TierLineMap = Partial<Record<OutcomeTier, string>>
type ReactionPerformBank = Partial<Record<Reaction, TierLineMap>>

const PERFORM_REACTION_BANK: Record<string, ReactionPerformBank> = {
  [STARTER_IDS.actionCompliment]: {
    negative: {
      negative: 'Sorry—that sounded rehearsed. I do mean it though.',
    },
    positive: {
      positive: 'I am glad that compliment reached you.',
      very_positive: 'You deserved every word of that.',
    },
  },
  [STARTER_IDS.actionJoke]: {
    negative: {
      negative: 'Okay, I will retire that joke forever.',
      neutral: 'Note to self: test jokes on someone else first.',
    },
    positive: {
      positive: 'There it is—that grin pays me back.',
      very_positive: 'We could do a whole bit together.',
    },
  },
  [STARTER_IDS.actionDisagree]: {
    negative: {
      negative: 'I do not want this to turn into a fight.',
    },
    positive: {
      positive: 'Thanks for not shutting me down.',
      very_positive: 'Debating you is still better than agreeing with strangers.',
    },
  },
}

function appendRespondExtras(
  project: Project,
  batch: DialogueTemplate[],
  triggerId: string,
  triggerName: string,
) {
  const bank = RESPOND_EXTRA_BANK[triggerId]
  for (const tier of TIERS) {
    const extras = bank?.[tier] ?? genericRespondExtras(triggerName, tier)
    for (let i = 0; i < extras.length; i++) {
      pushTemplate(project, batch, {
        role: 'respond',
        respondsToActionId: triggerId,
        tier,
        text: extras[i]!,
        variantLabel: `Reply alt ${i + 2}`,
        branchSlotId: slotId('respond', {
          respondsTo: triggerId,
          tier,
        }),
      })
    }
  }
}

function genericRespondExtras(
  triggerName: string,
  tier: OutcomeTier,
): string[] {
  const move = triggerName.toLowerCase()
  if (tier === 'negative') {
    return [`Not sure what to say after you ${move}.`, '…Okay.']
  }
  if (tier === 'neutral') {
    return [`Hmm. After you ${move}, I need a second.`, 'I hear you.']
  }
  if (tier === 'positive') {
    return [
      `That ${move} actually helped.`,
      'Thanks for saying that out loud.',
    ]
  }
  return [
    `You ${move} and I am still smiling.`,
    'That was exactly what I needed to hear.',
  ]
}

const RESPOND_EXTRA_BANK: Record<
  string,
  Partial<Record<OutcomeTier, string[]>>
> = {
  [STARTER_IDS.actionCompliment]: {
    negative: ['I… do not know what to say.', 'That felt intense.'],
    neutral: ['You are kind.', 'I appreciate the thought.'],
    positive: ['That warms me up.', 'You always know what to say.'],
    very_positive: ['Stop—you are too much.', 'I will remember that.'],
  },
  [STARTER_IDS.actionFlirt]: {
    negative: ['Let us not.', 'I am flattered, but no.'],
    neutral: ['You are persistent.', 'Smooth. Real smooth.'],
    positive: ['You are trouble.', 'Keep talking—I am listening.'],
    very_positive: ['Now you are just showing off.', 'Fine. You win this round.'],
  },
  [STARTER_IDS.actionJoke]: {
    negative: ['Please no more.', 'That physically hurt.'],
    positive: ['Again—do it again.', 'I needed that laugh.'],
    very_positive: ['Comedy duo when?', 'You have a stage presence.'],
  },
  [STARTER_IDS.actionShareFeeling]: {
    negative: ['That is a lot…', 'Give me a moment.'],
    positive: ['I am here for it.', 'Thank you for telling me.'],
    very_positive: ['I will hold this carefully.', 'You can always tell me.'],
  },
  [STARTER_IDS.actionGreetWarm]: {
    positive: ['Hey—you look good today.', 'I was hoping you would show up.'],
    very_positive: ['You just made the room brighter.', 'Perfect timing.'],
  },
  [STARTER_IDS.actionTalkAbout]: {
    positive: ['{topic} has been haunting my playlist.', 'Yes—more {topic}.'],
    very_positive: [
      'Finally someone who gets {topic}.',
      'We could monologue about {topic} for hours.',
    ],
  },
}

function appendReactionRespondMatrix(
  project: Project,
  batch: DialogueTemplate[],
  triggerId: string,
  triggerName: string,
) {
  for (const reaction of REACTIONS) {
    for (const tier of TIERS) {
      const lines = reactionRespondLines(triggerId, triggerName, reaction, tier)
      for (let i = 0; i < lines.length; i++) {
        pushTemplate(project, batch, {
          role: 'respond',
          respondsToActionId: triggerId,
          tier,
          reactionOutcome: reaction,
          text: lines[i]!,
          variantLabel: `Reaction · ${reaction}`,
          branchSlotId: slotId('respond', {
            respondsTo: triggerId,
            tier,
            reaction,
          }),
        })
      }
    }
  }
}

function reactionRespondLines(
  triggerId: string,
  triggerName: string,
  reaction: Reaction,
  tier: OutcomeTier,
): string[] {
  const custom = REACTION_RESPOND_BANK[triggerId]?.[reaction]?.[tier]
  if (custom?.length) return custom
  const move = triggerName.toLowerCase()
  const templates: Record<Reaction, Record<OutcomeTier, string>> = {
    negative: {
      negative: `When you ${move}, it stings a little.`,
      neutral: `I did not love that ${move}, honestly.`,
      positive: `Even a rough ${move} is still you talking to me.`,
      very_positive: `You ${move} and I am trying not to overthink it.`,
    },
    neutral: {
      negative: `Okay. ${move}. Noted.`,
      neutral: `I will sit with that ${move} for a second.`,
      positive: `Fair—that ${move} was reasonable.`,
      very_positive: `That ${move} was… surprisingly gentle.`,
    },
    mixed: {
      negative: `Mixed feelings after that ${move}.`,
      neutral: `Part of me liked that ${move}, part of me did not.`,
      positive: `You ${move} and I am not sure whether to laugh or sigh.`,
      very_positive: `Classic you—${move} and somehow I am still charmed.`,
    },
    positive: {
      negative: `That ${move} helped more than I expected.`,
      neutral: `Thanks for the ${move}. Sincerely.`,
      positive: `You ${move} and it actually landed well.`,
      very_positive: `That ${move}? Chef's kiss.`,
    },
  }
  const second = {
    negative: `Still processing that ${move}.`,
    neutral: `Give me a beat after that ${move}.`,
    mixed: `Partly relieved after you ${move}.`,
    positive: `Yeah—that ${move} worked on me.`,
  }
  return [templates[reaction][tier], second[reaction]]
}

const REACTION_RESPOND_BANK: Record<
  string,
  Partial<Record<Reaction, Partial<Record<OutcomeTier, string[]>>>>
> = {
  [STARTER_IDS.actionFlirt]: {
    negative: {
      negative: ['Please do not do that again.', 'I need space.'],
      neutral: ['Let us stay friends.', 'That is a lot.'],
    },
    positive: {
      positive: ['You are impossible.', 'Keep going.'],
      very_positive: ['I am blushing.', 'You win.'],
    },
  },
  [STARTER_IDS.actionCompliment]: {
    negative: {
      negative: ['That felt backhanded.', 'Were you being sarcastic?'],
    },
    positive: {
      very_positive: ['You always know the right words.', 'Say it again.'],
    },
  },
}

const NPC_PAIRS: {
  npc: string
  player: string
  lines: Partial<Record<OutcomeTier, string[]>>
  tiers?: OutcomeTier[]
}[] = [
  {
    npc: STARTER_IDS.actionCompliment,
    player: STARTER_IDS.actionShareFeeling,
    lines: {
      negative: [
        'You compliment me while I am vulnerable? That is… complicated.',
      ],
      neutral: ['A compliment helps, but I am still processing.'],
      positive: [
        'Hearing that while I open up—it matters.',
        'You saying that makes honesty easier.',
      ],
      very_positive: [
        'That is exactly what I needed before I shared more.',
        'You and kindness—lethal combo.',
      ],
    },
  },
  {
    npc: STARTER_IDS.actionJoke,
    player: STARTER_IDS.actionJoke,
    lines: {
      negative: ['Two bad jokes do not make a good one.', 'Strike two.'],
      neutral: ['Your turn, my turn—okay.'],
      positive: ['Volley away—I can keep up.', 'This is our bit now.'],
      very_positive: ['Comedy club duo, you and me.', 'Encore!'],
    },
  },
  {
    npc: STARTER_IDS.actionTalkInstruments,
    player: STARTER_IDS.actionTalkAbout,
    lines: {
      neutral: ['Since you brought up {topic}—I play a little too.'],
      positive: [
        '{topic} talk? Same—let me tell you about my instrument.',
      ],
      very_positive: [
        'You like {topic}? We should jam.',
        'Music nerd high-five—yes.',
      ],
    },
  },
  {
    npc: STARTER_IDS.actionAskPiece,
    player: STARTER_IDS.actionTalkInstruments,
    lines: {
      negative: ['Pieces are messy right now—maybe later.'],
      positive: [
        'Since you asked about instruments—want a sneak peek of my piece?',
      ],
      very_positive: [
        'You primed me perfectly—listen to this riff.',
      ],
    },
  },
  {
    npc: STARTER_IDS.actionProposeCollab,
    player: STARTER_IDS.actionAskPiece,
    lines: {
      neutral: ['Collab is scary—but you asked about my piece, so maybe.'],
      positive: ['If you are curious about my work—let us collaborate.'],
      very_positive: ['Yes—your question was the sign I needed.'],
    },
  },
  {
    npc: STARTER_IDS.actionFlirt,
    player: STARTER_IDS.actionCompliment,
    lines: {
      negative: ['Flirting right after a compliment? Bold.'],
      neutral: ['Compliment then flirt—I see you.'],
      positive: ['You compliment me then flirt? Unfair combo.'],
      very_positive: ['Keep that energy—I am here for it.'],
    },
  },
  {
    npc: STARTER_IDS.actionDisagree,
    player: STARTER_IDS.actionShareFeeling,
    lines: {
      negative: ['I opened up and you disagree? Ouch.'],
      neutral: ['I hear your disagreement—we can hold both.'],
      positive: ['Thanks for being honest even when I was vulnerable.'],
      very_positive: ['Hard truths after honesty—that is respect.'],
    },
  },
  {
    npc: STARTER_IDS.actionGreetWarm,
    player: STARTER_IDS.actionGreetFlat,
    lines: {
      negative: ['You sounded flat—I will try to warm this up.'],
      neutral: ['I will meet your energy halfway.'],
      positive: ['Your quiet hello still makes me smile.'],
      very_positive: ['Even a small hello from you feels big.'],
    },
  },
]

function appendStarterNpcPairs(project: Project, batch: DialogueTemplate[]) {
  for (const pair of NPC_PAIRS) {
    const npc = project.actions.find((a) => a.id === pair.npc)
    const player = project.actions.find((a) => a.id === pair.player)
    if (!npc || !player) continue
    for (const tier of pair.tiers ?? TIERS) {
      const lines = pair.lines[tier]
      if (!lines?.length) continue
      for (let i = 0; i < lines.length; i++) {
        pushTemplate(project, batch, {
          role: 'respond',
          actionId: pair.npc,
          respondsToActionId: pair.player,
          tier,
          text: lines[i]!,
          variantLabel: `After ${player.name}`,
          branchSlotId: slotId('respond', {
            respondsTo: pair.player,
            speakerId: pair.npc,
            tier,
          }),
        })
      }
    }
  }
}

const CONDITIONAL_PACKS: {
  id: string
  label: string
  role: 'perform' | 'respond'
  actionId?: string
  respondsTo?: string
  speakerId?: string
  tier: OutcomeTier
  reaction?: Reaction
  text: string
  conditions: ConditionNode
}[] = [
  {
    id: 'shy_joke',
    label: 'Shy after joke',
    role: 'respond',
    speakerId: STARTER_IDS.actionJoke,
    respondsTo: STARTER_IDS.actionJoke,
    tier: 'neutral',
    text: 'I… did not know how to react to that joke.',
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trait',
          refId: STARTER_IDS.traitShy,
          comparator: 'has',
          value: true,
        },
      ],
    },
  },
  {
    id: 'shy_flirt',
    label: 'Shy after flirt',
    role: 'respond',
    respondsTo: STARTER_IDS.actionFlirt,
    tier: 'neutral',
    text: 'I get flustered when you flirt—I need a second.',
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trait',
          refId: STARTER_IDS.traitShy,
          comparator: 'has',
          value: true,
        },
      ],
    },
  },
  {
    id: 'warm_compliment',
    label: 'Warm recipient',
    role: 'respond',
    respondsTo: STARTER_IDS.actionCompliment,
    tier: 'positive',
    text: 'You say things like that and I forget how to be cool.',
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'mood',
          comparator: 'gte',
          value: 10,
        },
      ],
    },
  },
  {
    id: 'low_trust_disagree',
    label: 'Low trust disagree',
    role: 'respond',
    respondsTo: STARTER_IDS.actionDisagree,
    tier: 'negative',
    reaction: 'negative',
    text: 'We do not know each other enough for you to push back like that.',
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'trust',
          comparator: 'lt',
          value: 30,
        },
      ],
    },
  },
  {
    id: 'high_trust_share',
    label: 'High trust share',
    role: 'respond',
    respondsTo: STARTER_IDS.actionShareFeeling,
    tier: 'very_positive',
    reaction: 'positive',
    text: 'You can tell me anything—you know that, right?',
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
  },
  {
    id: 'warm_greet_warm',
    label: 'Warm mood warm greet',
    role: 'perform',
    actionId: STARTER_IDS.actionGreetWarm,
    tier: 'very_positive',
    text: '{target_name}! You caught me in the best mood—hi.',
    conditions: {
      type: 'group',
      op: 'AND',
      children: [
        {
          type: 'leaf',
          who: 'actor',
          subject: 'happiness',
          comparator: 'gte',
          value: 20,
        },
      ],
    },
  },
]

function appendStarterConditionals(project: Project, batch: DialogueTemplate[]) {
  for (const pack of CONDITIONAL_PACKS) {
    const actionExists =
      !pack.actionId || project.actions.some((a) => a.id === pack.actionId)
    const triggerExists =
      !pack.respondsTo || project.actions.some((a) => a.id === pack.respondsTo)
    if (!actionExists || !triggerExists) continue

    const sid = slotId(pack.role, {
      actionId: pack.actionId,
      respondsTo: pack.respondsTo,
      speakerId: pack.speakerId,
      tier: pack.tier,
      reaction: pack.reaction,
      cond: true,
    })
    if (hasInSlot(project, sid, pack.text)) continue

    pushTemplate(project, batch, {
      role: pack.role,
      actionId: pack.role === 'perform' ? pack.actionId : pack.speakerId,
      respondsToActionId: pack.respondsTo,
      tier: pack.tier,
      reactionOutcome: pack.reaction,
      text: pack.text,
      variantLabel: pack.label,
      branchSlotId: sid,
      conditions: pack.conditions,
    })
  }
}