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

function collectConditionSubjects(node: ConditionNode, out: Set<string>): void {
  if (node.type === 'leaf') out.add(String(node.subject))
  else node.children.forEach((c) => collectConditionSubjects(c, out))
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
    if (c.ageBracketId === refId) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'ageBracketId',
      })
    }
    if (c.genderId === refId) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'genderId',
      })
    }
    if ((c.sexualPreferenceIds ?? []).includes(refId)) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'sexualPreferenceIds',
      })
    }
  }
  for (const a of project.sexualAttractions) {
    if ((a.compatibleGenderIds ?? []).includes(refId)) {
      deps.push({
        entityType: 'sexualAttraction',
        entityId: a.id,
        entityName: a.name,
        field: 'compatibleGenderIds',
      })
    }
  }
  for (const c of project.characters) {
    if (refId in c.emotionalState) {
      deps.push({
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        field: 'emotionalState',
      })
    }
  }
  for (const a of project.dialogueActs) {
    for (const eff of a.effects) {
      if (eff.field === refId)
        deps.push({
          entityType: 'action',
          entityId: a.id,
          entityName: a.name,
          field: 'effects',
        })
    }
    const subjects = new Set<string>()
    collectConditionSubjects(a.eligibility, subjects)
    if (subjects.has(refId))
      deps.push({
        entityType: 'action',
        entityId: a.id,
        entityName: a.name,
        field: 'eligibility',
      })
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
  for (const d of project.dialogueLines) {
    if (d.dialogueActId === refId)
      deps.push({
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 40),
        field: 'actionId',
      })
    if (d.respondsToIntent && d.dialogueActId === refId)
      deps.push({
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 40),
        field: 'respondsToIntent',
      })
  }
  for (const a of project.dialogueActs) {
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
  for (const s of project.skills) {
    if (s.categoryId === refId) {
      deps.push({
        entityType: 'skill',
        entityId: s.id,
        entityName: s.name,
        field: 'categoryId',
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

type RefCollection =
  | 'traits'
  | 'skills'
  | 'preferences'
  | 'interests'
  | 'dialogueActs'
  | 'categories'
  | 'ageBrackets'
  | 'genders'
  | 'sexualAttractions'

function exists(project: Project, collection: RefCollection, id: string): boolean {
  const map = {
    traits: project.traits,
    skills: project.skills,
    preferences: project.preferences,
    interests: project.interests,
    dialogueActs: project.dialogueActs,
    categories: project.categories,
    ageBrackets: project.ageBrackets,
    genders: project.genders,
    sexualAttractions: project.sexualAttractions,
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
    if (c.ageBracketId && !exists(project, 'ageBrackets', c.ageBracketId)) {
      issues.push({
        severity: 'error',
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        refId: c.ageBracketId,
        message: 'Missing age bracket reference',
      })
    }
    if (c.genderId && !exists(project, 'genders', c.genderId)) {
      issues.push({
        severity: 'error',
        entityType: 'character',
        entityId: c.id,
        entityName: c.name,
        refId: c.genderId,
        message: 'Missing gender reference',
      })
    }
    for (const prefId of c.sexualPreferenceIds ?? []) {
      if (!exists(project, 'sexualAttractions', prefId)) {
        issues.push({
          severity: 'error',
          entityType: 'character',
          entityId: c.id,
          entityName: c.name,
          refId: prefId,
          message: 'Missing sexual preference reference',
        })
      }
    }
  }
  for (const a of project.sexualAttractions) {
    for (const gid of a.compatibleGenderIds ?? []) {
      if (!exists(project, 'genders', gid)) {
        issues.push({
          severity: 'error',
          entityType: 'sexualAttraction',
          entityId: a.id,
          entityName: a.name,
          refId: gid,
          message: 'Missing gender reference on compatible genders',
        })
      }
    }
  }
  for (const a of project.dialogueActs) {
    if (!a.endsConversation) {
      const hasPerform = project.dialogueLines.some(
        (d) =>
          d.enabled &&
          d.dialogueActId === a.id &&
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
  }
  for (const d of project.dialogueLines) {
    if (d.dialogueActId && !exists(project, 'dialogueActs', d.dialogueActId))
      issues.push({
        severity: 'error',
        entityType: 'dialogue',
        entityId: d.id,
        entityName: d.text.slice(0, 30),
        refId: d.dialogueActId,
        message: 'Missing action reference',
      })
    if (d.respondsToIntent) {
      const act = project.dialogueActs.find((a) => a.intent === d.respondsToIntent)
      if (!act) {
        issues.push({
          severity: 'warning',
          entityType: 'dialogue',
          entityId: d.id,
          entityName: d.text.slice(0, 30),
          refId: d.respondsToIntent,
          message: 'No dialogue act with responds-to intent',
        })
      }
    }
  }
  const ids = new Set<string>()
  const all = [
    ...project.traits,
    ...project.characters,
    ...project.dialogueActs,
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