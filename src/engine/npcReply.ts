import type { Project } from '../schema/entities'
import {
  evaluateEligibility,
  type EvalContext,
} from './conditions'
import { mulberry32, seedFromSession } from './rng'

/** Extra score when the NPC picks a reactive-tagged action */
const REACTIVE_TAG_BONUS = 5

/** Bonus when NPC action is a natural reply to the player's last action */
const REPLY_PREFERENCE_BONUS: Record<string, string[]> = {
  action_greet: ['action_compliment', 'action_ask_interests', 'action_share_feeling'],
  action_ask_interests: ['action_share_feeling', 'action_compliment', 'action_ask_interests'],
  action_compliment: ['action_share_feeling', 'action_compliment', 'action_flirt'],
  action_tell_joke: ['action_tell_joke', 'action_compliment', 'action_ask_interests'],
  action_share_feeling: ['action_share_feeling', 'action_compliment'],
  action_disagree: ['action_disagree', 'action_share_feeling', 'action_compliment'],
  action_flirt: ['action_flirt', 'action_compliment', 'action_share_feeling'],
  action_talk_instruments: [
    'action_ask_piece',
    'action_talk_instruments',
    'action_compliment',
  ],
  action_ask_piece: [
    'action_propose_collab',
    'action_talk_instruments',
    'action_share_feeling',
  ],
  action_propose_collab: ['action_compliment', 'action_ask_piece'],
}

/**
 * Chooses an NPC response action after the player acts.
 * Favors eligible, non-ending actions with tag overlap to the last player action.
 */
export function pickNpcAction(
  project: Project,
  ctx: EvalContext,
  lastPlayerActionId: string | undefined,
  sessionId: string,
  turnIndex: number,
): string | null {
  const last = lastPlayerActionId
    ? project.actions.find((a) => a.id === lastPlayerActionId)
    : undefined

  const scored: { id: string; score: number }[] = []

  const npcTurns = (ctx.sessionTurns ?? []).filter(
    (t) => t.actorId === ctx.actor.id,
  ).length
  const drained =
    ctx.actor.emotionalState.socialBattery < 30 ||
    ctx.actor.emotionalState.energy < 25 ||
    ctx.actor.emotionalState.mood < -15
  const initiativeTrait = ctx.actor.traitAssignments.some((ta) => {
    const def = ctx.project.traits.find((t) => t.id === ta.traitId && t.enabled)
    return def?.modifiers.some((m) =>
      (m.appliesToTags ?? []).includes('initiative'),
    )
  })

  for (const action of project.actions) {
    if (!action.enabled) continue
    if (action.endsConversation && npcTurns < 2) continue
    const elig = evaluateEligibility(action, {
      ...ctx,
      currentActionId: action.id,
    })
    if (!elig.eligible) continue

    let score = action.baseScore + 3
    if (action.endsConversation && drained) score += 14
    else if (action.endsConversation) score -= 3
    if (action.tags.includes('initiative')) {
      score += initiativeTrait ? 4 : -8
    }
    if (action.tags.includes('reactive')) score += REACTIVE_TAG_BONUS
    if (last) {
      const sharedTags = action.tags.filter((t) => last.tags.includes(t))
      score += sharedTags.length * 4
      if (action.id === last.id) score -= 4
      const prefs = REPLY_PREFERENCE_BONUS[last.id]
      if (prefs?.includes(action.id)) {
        score += 6
      } else {
        const affinityTags = [
          'romantic',
          'playful',
          'repair',
          'confrontation',
          'deep',
          'social',
        ] as const
        for (const tag of affinityTags) {
          if (last.tags.includes(tag) && action.tags.includes(tag)) {
            score += 4
          }
        }
        const families = [
          'starting',
          'asking',
          'sharing_and_revealing',
          'responding',
          'positive_social_actions',
          'playful_actions',
          'negative_social_actions',
          'romantic_actions',
          'conflict_resolution',
          'ending_and_transitioning',
        ] as const
        const lastFamily = last.tags.find((t) =>
          (families as readonly string[]).includes(t),
        )
        const actFamily = action.tags.find((t) =>
          (families as readonly string[]).includes(t),
        )
        if (lastFamily && actFamily === lastFamily) score += 3
        if (lastFamily === 'asking' && actFamily === 'sharing_and_revealing') {
          score += 5
        }
        if (lastFamily === 'playful_actions' && actFamily === 'playful_actions') {
          score += 2
        }
      }
    }
    scored.push({ id: action.id, score })
  }

  if (scored.length === 0) {
    for (const action of project.actions) {
      if (!action.enabled) continue
      if (action.endsConversation && npcTurns < 2) continue
      if (evaluateEligibility(action, ctx).eligible) {
        scored.push({ id: action.id, score: action.baseScore })
      }
    }
  }

  if (scored.length === 0) return null

  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]!.score
  const tier = scored.filter((c) => c.score >= best - 2)
  const rng = mulberry32(seedFromSession(sessionId, turnIndex + 9001))
  return tier[Math.floor(rng() * tier.length)]!.id
}