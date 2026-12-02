import { defaultSessionNarrative } from '../../engine/narrative'
import { newId } from '../../schema/ids'
import type { ConversationSession, Project } from '../../schema/entities'

export function startConversation(
  _project: Project,
  participantA: string,
  participantB: string,
  initiatorId: string,
): ConversationSession {
  return {
    id: newId('session'),
    participantIds: [participantA, participantB],
    initiatorId,
    startedAt: new Date().toISOString(),
    status: 'active',
    turnIds: [],
    narrative: defaultSessionNarrative(),
  }
}

export function endConversation(
  session: ConversationSession,
  reason: string,
): ConversationSession {
  return {
    ...session,
    status: 'ended',
    endedAt: new Date().toISOString(),
    narrative: {
      ...session.narrative,
      flags: [...session.narrative.flags, `ended:${reason}`],
    },
  }
}

export function shouldEndFromAction(endsConversation: boolean): boolean {
  return endsConversation
}

export function engagementLow(
  turnCount: number,
  lastTiers: string[],
): boolean {
  if (turnCount < 4) return false
  const negatives = lastTiers.filter((t) => t === 'negative').length
  return negatives >= 3
}