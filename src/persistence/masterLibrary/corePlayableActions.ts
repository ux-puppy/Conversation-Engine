/**
 * Curated actions that are enabled for live simulation on the Master Library preset.
 * The full catalog stays in the project (disabled) for authoring in Interactions.
 */
export const CORE_PLAYABLE_ACTION_NAMES = new Set([
  'Say hello',
  'Greet casually',
  'Start small talk',
  'Ask how someone is',
  'Introduce yourself',
  'Ask what someone is doing',
  'Make an observation',
  'Start with a compliment',
  'Ask an open-ended question',
  'Ask a follow-up question',
  'Ask for an opinion',
  'Ask about preferences',
  'Ask about feelings',
  'Share an experience',
  'Share an opinion',
  'Share a memory',
  'Confess a feeling',
  'Admit a mistake',
  'Agree',
  'Disagree',
  'Show interest',
  'Give a short answer',
  'Compliment',
  'Encourage',
  'Thank someone',
  'Show empathy',
  'Tell a joke',
  'Tease gently',
  'Express disappointment',
  'Flirt',
  'Give a romantic compliment',
  'Apologise',
  'Explain your perspective',
  'Change topic',
  'Say goodbye',
  'End politely',
])

export function isCorePlayableAction(name: string): boolean {
  return CORE_PLAYABLE_ACTION_NAMES.has(name)
}