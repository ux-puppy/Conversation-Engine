import type {
  ConversationSession,
  DialogueActDefinition,
  Relationship,
  SessionNarrative,
} from '../schema/entities'

type NarrativeEffects = NonNullable<DialogueActDefinition['narrative']>

export function defaultSessionNarrative(): SessionNarrative {
  return {
    flags: [],
    recentIntentIds: [],
    openQuestionIds: [],
    repetition: {
      actCounts: {},
      lineCounts: {},
      topicCounts: {},
      lastReactionByAct: {},
    },
  }
}

function mergeFlags(
  flags: string[],
  add: string[] | undefined,
  remove: string[] | undefined,
): string[] {
  const set = new Set(flags)
  for (const f of add ?? []) set.add(f)
  for (const f of remove ?? []) set.delete(f)
  return [...set]
}

export function applyNarrativeEffects(
  session: ConversationSession,
  relationshipAb: Relationship,
  effects: NarrativeEffects | undefined,
): { session: ConversationSession; relationshipAb: Relationship } {
  if (!effects) return { session, relationshipAb }

  const sessionNarrative: SessionNarrative = {
    ...defaultSessionNarrative(),
    ...session.narrative,
    topicInterestId:
      effects.topicInterestId ?? session.narrative?.topicInterestId,
    flags: mergeFlags(
      session.narrative?.flags ?? [],
      effects.addSessionFlags,
      effects.removeSessionFlags,
    ),
  }

  return {
    session: { ...session, narrative: sessionNarrative },
    relationshipAb: {
      ...relationshipAb,
      narrativeFlags: mergeFlags(
        relationshipAb.narrativeFlags ?? [],
        effects.addRelationshipFlags,
        effects.removeRelationshipFlags,
      ),
    },
  }
}

export function applyActNarrative(
  session: ConversationSession,
  relationshipAb: Relationship,
  act: DialogueActDefinition,
): { session: ConversationSession; relationshipAb: Relationship } {
  return applyNarrativeEffects(session, relationshipAb, act.narrative)
}

/** @deprecated */
export const applyActionNarrative = applyActNarrative
