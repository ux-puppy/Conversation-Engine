import type { ConditionLeaf, ConditionNode } from '../schema/conditions'
import type { Project } from '../schema/entities'

function defName(
  project: Project,
  subject: ConditionLeaf['subject'],
  refId?: string,
): string {
  if (!refId) return ''
  const lists = {
    trait: project.traits,
    skill: project.skills,
    preference: project.preferences,
    interest: project.interests,
  } as const
  if (subject in lists) {
    const list = lists[subject as keyof typeof lists]
    return list.find((d) => d.id === refId)?.name ?? refId.slice(0, 8)
  }
  return refId
}

function actionName(project: Project, id: string) {
  return project.actions.find((a) => a.id === id)?.name ?? id.slice(0, 10)
}

export function formatConditionLeaf(
  project: Project,
  leaf: ConditionLeaf,
): string {
  const who = leaf.who === 'actor' ? 'Actor' : 'Target'
  const ref = defName(project, leaf.subject, leaf.refId)
  let subject =
    ref && ['trait', 'skill', 'preference', 'interest'].includes(leaf.subject)
      ? `${leaf.subject} (${ref})`
      : leaf.subject
  if (
    leaf.subject === 'currentAction' ||
    leaf.subject === 'recentAction' ||
    leaf.subject === 'ownLastAction'
  ) {
    subject = `${leaf.subject} (${actionName(project, String(leaf.value))})`
  }
  if (leaf.subject === 'topicInterest' && leaf.refId) {
    subject = `topicInterest (${defName(project, 'interest', leaf.refId)})`
  }
  if (
    (leaf.subject === 'sessionFlag' ||
      leaf.subject === 'relationshipFlag') &&
    leaf.refId
  ) {
    const fn =
      project.narrativeFlags.find((f) => f.id === leaf.refId)?.name ?? leaf.refId
    subject = `${leaf.subject} (${fn})`
  }
  if (leaf.subject === 'sessionAction' && leaf.refId) {
    subject = `sessionAction (${actionName(project, leaf.refId)})`
  }
  if (leaf.comparator === 'has' || leaf.comparator === 'notHas') {
    if (leaf.subject === 'sharedMemory') {
      return `${who} sharedMemory "${leaf.value}" ${leaf.comparator}`
    }
    return `${who} ${subject} ${leaf.comparator}`
  }
  if (leaf.subject === 'currentAction' || leaf.subject === 'recentAction') {
    return `${subject} ${leaf.comparator} ${leaf.value}`
  }
  return `${who} ${subject} ${leaf.comparator} ${leaf.value}`
}

export function countConditionNodes(node: ConditionNode): number {
  if (node.type === 'leaf') return 1
  if (node.children.length === 0) return 0
  return node.children.reduce((n, c) => n + countConditionNodes(c), 0)
}

export function conditionIsEmpty(node: ConditionNode): boolean {
  return countConditionNodes(node) === 0
}