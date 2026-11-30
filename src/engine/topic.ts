import type {
  ActionDefinition,
  ConversationSession,
  Project,
} from '../schema/entities'

export function resolveTopicLabel(
  project: Project,
  session: ConversationSession,
  action: ActionDefinition,
): string {
  const topicId =
    session.narrative?.topicInterestId ??
    action.narrative?.topicInterestId
  if (topicId) {
    const interest = project.interests.find(
      (i) => i.id === topicId && i.enabled,
    )
    if (interest) return interest.name
  }
  for (const tag of action.tags) {
    const byId = project.interests.find((i) => i.id === tag && i.enabled)
    if (byId) return byId.name
    const byTag = project.interests.find(
      (i) => i.enabled && i.tags.includes(tag),
    )
    if (byTag) return byTag.name
  }
  return action.tags[0] ?? 'that'
}