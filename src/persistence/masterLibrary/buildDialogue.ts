import type { ActionDefinition, DialogueTemplate, Project } from '../../schema/entities'
import { dlgId } from './slug'

const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const

type TierLines = [string, string, string, string]

const GROUP_LINES: Record<string, TierLines> = {
  starting: [
    'Oh—hi, {target_name}.',
    'Hey, {target_name}.',
    'Hello, {target_name}! Good to see you.',
    "{target_name}! I've been hoping to chat.",
  ],
  asking: [
    'So… {topic}?',
    'Can I ask you about {topic}?',
    "What's your take on {topic}?",
    "I'd love your thoughts on {topic}.",
  ],
  sharing_and_revealing: [
    'This might sound odd, but…',
    'Can I share something about {topic}?',
    "Honestly, I've been thinking about {topic}.",
    'I trust you—{topic} has been on my mind.',
  ],
  responding: [
    'Hmm. Not sure.',
    'I see what you mean.',
    'That makes sense.',
    'Absolutely—that resonates.',
  ],
  positive_social_actions: [
    'You seem… fine, I guess.',
    'That was kind of you.',
    'I really appreciate that.',
    '{target_name}, that meant a lot to me.',
  ],
  playful_actions: [
    'Was that a joke? …Maybe.',
    'Okay, that got a grin out of me.',
    "Ha! You're trouble.",
    "{target_name}, you're hilarious about {topic}.",
  ],
  negative_social_actions: [
    'That stung a little.',
    "I don't agree, but… okay.",
    "That's not fair.",
    "I'm upset we went there.",
  ],
  romantic_actions: [
    'Did you mean that the way it sounded?',
    'You have my attention.',
    "I like where this is going.",
    '{target_name}… you make me smile.',
  ],
  conflict_resolution: [
    "I'm still processing.",
    "Let's clear the air.",
    "I'm sorry if I hurt you.",
    'Thank you for talking this through with me.',
  ],
  ending_and_transitioning: [
    'Anyway—later.',
    'I should get going soon.',
    'This was nice. Talk soon?',
    "Let's pick this up again—I'd like that.",
  ],
}

const HANDTUNED: Record<string, TierLines> = {
  action_say_hello: [
    '…Hi.',
    'Hey. {target_name}.',
    'Oh—hello, I guess.',
    'Hi, {target_name}. Sorry, long day.',
  ],
  action_say_hello_warm: [
    'Oh—hello, {target_name}.',
    'Hey, {target_name}! Good to see you.',
    'Hi there, {target_name}.',
    "{target_name}! I've been hoping to run into you.",
  ],
  action_talk_about: [
    'So… {topic}, huh?',
    'I have been thinking about {topic} lately.',
    'Can we dig into {topic} for a minute?',
    "Let's really get into {topic}.",
  ],
  action_say_goodbye: [
    'See you.',
    'Take care, {target_name}.',
    'Glad we talked—bye for now.',
    "Until next time, {target_name}.",
  ],
}

function groupForAction(action: ActionDefinition): string {
  return action.tags.find((t) => GROUP_LINES[t]) ?? 'default'
}

function performLines(action: ActionDefinition): TierLines {
  if (HANDTUNED[action.id]) return HANDTUNED[action.id]
  const g = groupForAction(action)
  if (g !== 'default' && GROUP_LINES[g]) return GROUP_LINES[g]
  const verb = action.name.toLowerCase()
  return [
    `${action.name}… about {topic}.`,
    `{actor_name} tries to ${verb}.`,
    `{actor_name}: ${action.name} ({topic}).`,
    `{actor_name} ${verb} with enthusiasm about {topic}.`,
  ]
}

const RESPOND_LINES: TierLines = [
  '…',
  'Hm.',
  'I hear you.',
  "That's really something.",
]

export function buildMasterDialogue(actions: ActionDefinition[]): DialogueTemplate[] {
  const out: DialogueTemplate[] = []
  let sort = 0

  for (const action of actions) {
    if (action.endsConversation) continue
    const lines = performLines(action)
    tiers.forEach((tier, i) => {
      out.push({
        id: dlgId(`${action.id}_perform_${tier}`),
        text: lines[i],
        actionId: action.id,
        lineRole: 'perform',
        outcomeTier: tier,
        tags: action.tags,
        enabled: true,
        sortOrder: sort++,
        isFallback: false,
      })
    })

    tiers.forEach((tier, i) => {
      out.push({
        id: dlgId(`${action.id}_respond_${tier}`),
        text: RESPOND_LINES[i].includes('…')
          ? `After "${action.name}"… ${RESPOND_LINES[i]}`
          : `${RESPOND_LINES[i]} (re: ${action.name})`,
        respondsToActionId: action.id,
        lineRole: 'respond',
        outcomeTier: tier,
        tags: action.tags,
        enabled: true,
        sortOrder: sort++,
        isFallback: i === 1,
      })
    })
  }

  // Global fallbacks
  for (const tier of tiers) {
    out.push({
      id: dlgId(`fallback_perform_${tier}`),
      text: '{actor_name} says something about {topic}.',
      lineRole: 'perform',
      outcomeTier: tier,
      tags: [],
      enabled: true,
      sortOrder: sort++,
      isFallback: true,
    })
    out.push({
      id: dlgId(`fallback_respond_${tier}`),
      text: '{target_name} nods.',
      lineRole: 'respond',
      outcomeTier: tier,
      tags: [],
      enabled: true,
      sortOrder: sort++,
      isFallback: true,
    })
  }

  return out
}

/** Wrapper for tests that pass full project */
export function buildMasterDialogueForProject(project: Project): DialogueTemplate[] {
  return buildMasterDialogue(project.actions)
}