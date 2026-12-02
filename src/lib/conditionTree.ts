import type { ConditionLeaf, ConditionNode } from '../schema/conditions'
import type { Project } from '../schema/entities'
import {
  formatComparator,
  formatSubject,
  formatWho,
} from './conditionLabels'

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
  return project.dialogueActs.find((a) => a.id === id)?.name ?? id.slice(0, 10)
}

function flagName(_project: Project, id: string) {
  return id.slice(0, 24)
}

export function formatConditionLeaf(
  project: Project,
  leaf: ConditionLeaf,
): string {
  const who = formatWho(leaf.who)
  const comp = formatComparator(leaf.comparator)
  const subjectLabel = formatSubject(leaf.subject)
  const ref = defName(project, leaf.subject, leaf.refId)

  let detail = subjectLabel
  if (ref && ['trait', 'skill', 'preference', 'interest'].includes(leaf.subject)) {
    detail = `${subjectLabel}: ${ref}`
  }
  if (leaf.subject === 'topicInterest' && leaf.refId) {
    detail = `${subjectLabel}: ${defName(project, 'interest', leaf.refId)}`
  }
  if (
    (leaf.subject === 'sessionFlag' || leaf.subject === 'relationshipFlag') &&
    leaf.refId
  ) {
    detail = `${subjectLabel}: ${flagName(project, leaf.refId)}`
  }
  if (leaf.subject === 'sessionAction' && leaf.refId) {
    detail = `${subjectLabel}: ${actionName(project, leaf.refId)}`
  }
  if (
    leaf.subject === 'currentAction' ||
    leaf.subject === 'recentAction' ||
    leaf.subject === 'ownLastAction'
  ) {
    const action = actionName(project, String(leaf.value))
    if (leaf.comparator === 'has' || leaf.comparator === 'notHas') {
      return `${detail} ${comp} ${action}`
    }
    return `${detail} ${comp} “${action}”`
  }
  if (leaf.comparator === 'has' || leaf.comparator === 'notHas') {
    if (leaf.subject === 'sharedMemory') {
      return `${who} ${detail} ${comp} “${leaf.value}”`
    }
    return `${who} ${detail} ${comp}`
  }
  return `${who} ${detail} ${comp} ${leaf.value}`
}

export function countConditionNodes(node: ConditionNode): number {
  if (node.type === 'leaf') return 1
  if (node.children.length === 0) return 0
  return node.children.reduce((n, c) => n + countConditionNodes(c), 0)
}

export function conditionIsEmpty(node: ConditionNode): boolean {
  return countConditionNodes(node) === 0
}