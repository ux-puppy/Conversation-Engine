import type { ConditionGroup, ConditionLeaf, ConditionNode } from '../schema/conditions'
import { MoodThresholdsSchema } from '../schema/entities'
import type { ActionDefinition, Project } from '../schema/entities'

export const GREET_FAMILY_TAG = 'greet'
export const GREET_WARM_TAG = 'greet_warm'
export const GREET_FLAT_TAG = 'greet_flat'

export const DEFAULT_WARM_GREET_MOOD = 15

export function warmGreetThreshold(project: Project): number {
  return MoodThresholdsSchema.parse(project.settings.moodThresholds ?? {})
    .warmGreeting
}

export function warmGreetMoodEligibilityLeaf(
  project: Project,
): ConditionLeaf {
  return {
    type: 'leaf',
    who: 'actor',
    subject: 'mood',
    comparator: 'gte',
    value: warmGreetThreshold(project),
  }
}

export function isGreetFamilyAction(action: ActionDefinition): boolean {
  return action.tags.includes(GREET_FAMILY_TAG)
}

export function greetFamilyActionIds(project: Project): string[] {
  return project.actions.filter(isGreetFamilyAction).map((a) => a.id)
}

export function notUsedGreetThisSession(project: Project): ConditionNode {
  const ids = greetFamilyActionIds(project)
  if (ids.length === 0) {
    return { type: 'group', op: 'AND', children: [] }
  }
  return {
    type: 'group',
    op: 'AND',
    children: ids.map(
      (id): ConditionLeaf => ({
        type: 'leaf',
        who: 'actor',
        subject: 'sessionAction',
        refId: id,
        comparator: 'notHas',
        value: true,
      }),
    ),
  }
}

export function mergeWarmMoodEligibility(
  eligibility: ConditionGroup,
  project: Project,
): ConditionGroup {
  const leaf = warmGreetMoodEligibilityLeaf(project)
  const exists = eligibility.children.some(
    (c) => JSON.stringify(c) === JSON.stringify(leaf),
  )
  if (exists) return eligibility
  return {
    type: 'group',
    op: 'AND',
    children: [...eligibility.children, leaf],
  }
}

/** Short label for UI (mood -100..100). */
export function formatFeelingMood(
  mood: number,
  warmThreshold = DEFAULT_WARM_GREET_MOOD,
): string {
  if (mood >= 40) return `upbeat (${mood})`
  if (mood >= warmThreshold) return `okay (${mood})`
  if (mood >= -15) return `flat (${mood})`
  return `low (${mood})`
}