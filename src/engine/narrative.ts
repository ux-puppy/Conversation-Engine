import type {
  ActionDefinition,
  ConversationSession,
  Relationship,
  RuleDefinition,
  SessionNarrative,
} from '../schema/entities'

type NarrativeEffects = NonNullable<ActionDefinition['narrative']>

export function defaultSessionNarrative(): SessionNarrative {
  return { flags: [] }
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

export function applyActionNarrative(
  session: ConversationSession,
  relationshipAb: Relationship,
  action: ActionDefinition,
): { session: ConversationSession; relationshipAb: Relationship } {
  return applyNarrativeEffects(session, relationshipAb, action.narrative)
}

export function applyRuleNarrative(
  session: ConversationSession,
  relationshipAb: Relationship,
  rule: RuleDefinition,
): { session: ConversationSession; relationshipAb: Relationship } {
  return applyNarrativeEffects(session, relationshipAb, rule.narrativeEffects)
}