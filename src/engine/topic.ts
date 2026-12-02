import type {
  ConversationSession,
  DialogueActDefinition,
  Project,
} from '../schema/entities'

export function resolveTopicLabel(
  project: Project,
  session: ConversationSession,
  act: DialogueActDefinition,
): string {
  const topicId =
    session.narrative?.topicInterestId ??
    act.narrative?.topicInterestId
  if (topicId) {
    const interest = project.interests.find(
      (i) => i.id === topicId && i.enabled,
    )
    if (interest) return interest.name
  }
  for (const tag of act.tags) {
    const byId = project.interests.find((i) => i.id === tag && i.enabled)
    if (byId) return byId.name
    const byTag = project.interests.find(
      (i) => i.enabled && i.tags.includes(tag),
    )
    if (byTag) return byTag.name
  }
  return act.tags[0] ?? 'that'
}