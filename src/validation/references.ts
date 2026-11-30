import type { Project } from '../schema/entities'
import type { ConditionNode } from '../schema/conditions'

export type ReferenceIssue = {
  severity: 'error' | 'warning'
  entityType: string
  entityId: string
  entityName: string
  message: string
  refId?: string
}

export type Dependent = {
  entityType: string
  entityId: string
  entityName: string
  field: string
}

function collectConditionRefs(node: ConditionNode, out: Set<string>): void {
  if (node.type === 'leaf') {
    if (node.refId) out.add(node.refId)
    if (
      (node.subject === 'sessionFlag' ||
        node.subject === 'relationshipFlag' ||
        node.subject === 'sessionAction') &&
      node.refId
    )
      out.add(node.refId)
    if (
      (node.subject === 'currentAction' ||
        node.subject === 'recentAction' ||
        node.subject === 'ownLastAction') &&
      typeof node.value === 'string'
    )
      out.add(node.value)
  } else if (node.type === 'group') {
    node.children.forEach((c) => collectConditionRefs(c, out))
  }
}

export function findDependents(
  project: Project,
  refId: string,
): Dependent[] {
  const deps: Dependent[] = []
  for (const c of project.characters) {
    if (c.traitAssignments.some((t) => t.traitId === refId)) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'traitAssignments',
      })
    }
    if (c.interestValues.some((t) => t.interestId === refId)) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'interestValues',
      })
    }
    if (c.socialPreferenceValues.some((t) => t.preferenceId === refId)) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'socialPreferenceValues',
      })
    }
    if (c.skillLevels.some((t) => t.skillId === refId)) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'skillLevels',
      })
    }
  }
  for (const a of project.actions) {
    if (a.requiredSkillId === refId)
      deps.push({
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        field: 'requiredSkillId',
      })
    if (a.targetPreferenceId === refId)
      deps.push({
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        field: 'targetPreferenceId',
      })
    if (a.categoryId === refId)
      deps.push({
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        field: 'categoryId',
      })
    const refs = new Set<string>()
    collectConditionRefs(a.eligibility, refs)
    if (refs.has(refId))
      deps.push({
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        field: 'eligibility',
      })
  }
  for (const d of project.dialogueTemplates) {
    if (d.actionId === refId)
      deps.push({
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 40),
        field: 'actionId',
      })
    if (d.respondsToActionId === refId)
      deps.push({
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 40),
        field: 'respondsToActionId',
      })
  }
  for (const a of project.actions) {
    const n = a.narrative
    for (const fid of [
      ...(n?.addSessionFlags ?? []),
      ...(n?.removeSessionFlags ?? []),
      ...(n?.addRelationshipFlags ?? []),
      ...(n?.removeRelationshipFlags ?? []),
    ]) {
      if (fid === refId)
        deps.push({
          entityType: 'action',
          entityId: a.id,
          entityName: a.name,
          field: 'narrative',
        })
    }
  }
  for (const r of project.rules) {
    const refs = new Set<string>()
    collectConditionRefs(r.conditions, refs)
    if (refs.has(refId))
      deps.push({
        entityType: 'rule',
        entityId: r.id,
        entityName: r.name,
        field: 'conditions',
      })
    const ne = r.narrativeEffects
    for (const fid of [
      ...(ne?.addSessionFlags ?? []),
      ...(ne?.removeSessionFlags ?? []),
      ...(ne?.addRelationshipFlags ?? []),
      ...(ne?.removeRelationshipFlags ?? []),
    ]) {
      if (fid === refId)
        deps.push({
          entityType: 'rule',
          entityId: r.id,
          entityName: r.name,
          field: 'narrativeEffects',
        })
    }
  }
  for (const t of project.traits) {
    if (t.categoryId === refId)
      deps.push({
        entityType: 'trait',
        entityId: t.id,
        entityName: t.name,
        field: 'categoryId',
      })
  }
  return deps
}

function exists(
  project: Project,
  collection: 'traits' | 'skills' | 'preferences' | 'interests' | 'actions' | 'categories',
  id: string,
): boolean {
  const map = {
    traits: project.traits,
    skills: project.skills,
    preferences: project.preferences,
    interests: project.interests,
    actions: project.actions,
    categories: project.categories,
  }
  return map[collection].some((x) => x.id === id)
}

export function validateProject(project: Project): ReferenceIssue[] {
  const issues: ReferenceIssue[] = []
  for (const c of project.characters) {
    for (const t of c.traitAssignments) {
      if (!exists(project, 'traits', t.traitId))
        issues.push({
          severity: 'error',
          entityType: 'character',
          entityId: c.id,
          entityName: c.name,
          refId: t.traitId,
          message: `Missing trait reference`,
        })
      else if (!project.traits.find((x) => x.id === t.traitId)?.enabled)
        issues.push({
          severity: 'warning',
          entityType: 'character',
          entityId: c.id,
          entityName: c.name,
          refId: t.traitId,
          message: `Assigned trait is disabled`,
        })
    }
  }
  for (const a of project.actions) {
    if (!a.endsConversation) {
      const hasPerform = project.dialogueTemplates.some(
        (d) =>
          d.enabled &&
          (d.lineRole ?? 'perform') === 'perform' &&
          d.actionId === a.id &&
          !d.isFallback,
      )
      if (!hasPerform) {
        issues.push({
          severity: 'warning',
          entityType: 'action',
          entityId: a.id,
          entityName: a.name,
          message: 'No perform dialogue template for this action',
        })
      }
    }
    if (a.requiredSkillId && !exists(project, 'skills', a.requiredSkillId))
      issues.push({
        severity: 'error',
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        refId: a.requiredSkillId,
        message: 'Missing required skill',
      })
    if (
      a.targetPreferenceId &&
      !exists(project, 'preferences', a.targetPreferenceId)
    )
      issues.push({
        severity: 'error',
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        refId: a.targetPreferenceId,
        message: 'Missing target preference',
      })
    const n = a.narrative
    if (n?.topicInterestId && !exists(project, 'interests', n.topicInterestId))
      issues.push({
        severity: 'warning',
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        refId: n.topicInterestId,
        message: 'Missing narrative topic interest',
      })
    for (const fid of [
      ...(n?.addSessionFlags ?? []),
      ...(n?.addRelationshipFlags ?? []),
    ]) {
      if (!project.narrativeFlags.some((f) => f.id === fid))
        issues.push({
          severity: 'warning',
          entityType: 'action',
          entityId: a.id,
          entityName: a.name,
          refId: fid,
          message: 'Unknown narrative flag on action',
        })
    }
  }
  for (const d of project.dialogueTemplates) {
    if (d.actionId && !exists(project, 'actions', d.actionId))
      issues.push({
        severity: 'error',
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 30),
        refId: d.actionId,
        message: 'Missing action reference',
      })
    if (
      d.respondsToActionId &&
      !exists(project, 'actions', d.respondsToActionId)
    )
      issues.push({
        severity: 'error',
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 30),
        refId: d.respondsToActionId,
        message: 'Missing responds-to action reference',
      })
  }
  for (const r of project.rules) {
    const refs = new Set<string>()
    collectConditionRefs(r.conditions, refs)
    for (const id of refs) {
      if (
        project.traits.some((t) => t.id === id) ||
        project.interests.some((t) => t.id === id) ||
        project.preferences.some((t) => t.id === id) ||
        project.skills.some((t) => t.id === id) ||
        project.narrativeFlags.some((t) => t.id === id) ||
        project.actions.some((t) => t.id === id)
      )
        continue
      if (!id) continue
      issues.push({
        severity: 'warning',
        entityType: 'rule',
        entityId: r.id,
        entityName: r.name,
        refId: id,
        message: 'Unknown reference in rule conditions',
      })
    }
  }
  const ids = new Set<string>()
  const all = [
    ...project.traits,
    ...project.characters,
    ...project.actions,
  ] as { id: string }[]
  for (const e of all) {
    if (ids.has(e.id))
      issues.push({
        severity: 'error',
        entityType: 'project',
        entityId: project.id,
        entityName: project.name,
        refId: e.id,
        message: 'Duplicate entity ID',
      })
    ids.add(e.id)
  }
  return issues
}