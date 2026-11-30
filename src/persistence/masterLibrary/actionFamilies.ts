/** Maps action group ids to scoring, tags, and narrative wiring hints */
export type ActionFamily = {
  baseScore: number
  tags: string[]
  initiative?: boolean
  reactive?: boolean
  romantic?: boolean
  endsConversation?: boolean
  sessionFlags?: string[]
  relationshipFlags?: string[]
  minFamiliarity?: number
}

export const ACTION_FAMILY_BY_GROUP: Record<string, ActionFamily> = {
  starting: {
    baseScore: 5,
    tags: ['social', 'initiative'],
    initiative: true,
    sessionFlags: ['Conversation initiated', 'Greeting exchanged'],
  },
  asking: {
    baseScore: 3,
    tags: ['deep', 'initiative', 'reactive'],
    initiative: true,
    reactive: true,
  },
  sharing_and_revealing: {
    baseScore: 4,
    tags: ['deep', 'reactive'],
    reactive: true,
    sessionFlags: ['Personal disclosure'],
    relationshipFlags: ['Have shared a secret'],
  },
  responding: {
    baseScore: 2,
    tags: ['reactive'],
    reactive: true,
  },
  positive_social_actions: {
    baseScore: 5,
    tags: ['social', 'reactive'],
    reactive: true,
    sessionFlags: ['Compliment given'],
  },
  playful_actions: {
    baseScore: 4,
    tags: ['playful', 'reactive'],
    reactive: true,
    sessionFlags: ['Joke told'],
  },
  negative_social_actions: {
    baseScore: -2,
    tags: ['confrontation', 'reactive'],
    reactive: true,
    sessionFlags: ['Disagreement occurred', 'Conversation became tense'],
  },
  romantic_actions: {
    baseScore: 4,
    tags: ['romantic', 'reactive'],
    romantic: true,
    reactive: true,
    minFamiliarity: 25,
    sessionFlags: ['Have flirted'],
    relationshipFlags: ['Have confessed feelings'],
  },
  conflict_resolution: {
    baseScore: 3,
    tags: ['repair', 'reactive'],
    reactive: true,
    sessionFlags: ['Apology offered'],
    relationshipFlags: ['Have apologised'],
  },
  ending_and_transitioning: {
    baseScore: 2,
    tags: ['social'],
    endsConversation: false,
    sessionFlags: ['Topic changed'],
  },
}

const DEFAULT_FAMILY: ActionFamily = {
  baseScore: 2,
  tags: ['reactive'],
  reactive: true,
}

export function actionFamilyForGroup(groupId: string): ActionFamily {
  return ACTION_FAMILY_BY_GROUP[groupId] ?? DEFAULT_FAMILY
}

/** Keyword → intention tag for cross-linking */
export function intentionTagsFromName(name: string): string[] {
  const n = name.toLowerCase()
  const tags: string[] = []
  if (/flirt|romantic|attract|love|date/.test(n)) tags.push('flirt')
  if (/apolog|forgive|reconcil/.test(n)) tags.push('repair_relationship')
  if (/joke|tease|play/.test(n)) tags.push('entertain')
  if (/ask|question/.test(n)) tags.push('seek_information')
  if (/compliment|praise|encourage/.test(n)) tags.push('seek_approval')
  if (/goodbye|end/.test(n)) tags.push('end_interaction')
  if (/greet|hello|introduce/.test(n)) tags.push('build_rapport')
  if (/secret|confess|reveal/.test(n)) tags.push('create_intimacy')
  if (/disagree|critic|insult|blame/.test(n)) tags.push('confront')
  return tags
}