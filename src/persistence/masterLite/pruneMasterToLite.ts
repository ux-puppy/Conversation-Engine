import type { Project } from '../../schema/entities'
import type { ConditionNode } from '../../schema/conditions'
import { validateProject } from '../../validation/references'
import { MASTER_IDS } from '../masterLibrary/MASTER_IDS'
import { mergeById, sampleEvenly } from './sampleFraction'

export const MASTER_LITE_FRACTION = 0.2

const ANCHOR_ACTION_IDS = [
  MASTER_IDS.actionGreet,
  MASTER_IDS.actionTalkAbout,
  MASTER_IDS.actionEnd,
] as const

function collectConditionRefIds(node: ConditionNode, out: Set<string>): void {
  if (node.type === 'leaf') {
    if (node.refId) out.add(node.refId)
    if (
      typeof node.value === 'string' &&
      (node.subject === 'currentAction' ||
        node.subject === 'recentAction' ||
        node.subject === 'ownLastAction')
    ) {
      out.add(node.value)
    }
  } else {
    for (const child of node.children) collectConditionRefIds(child, out)
  }
}

function narrativeFlagIdsFromProject(project: Project): Set<string> {
  const out = new Set<string>()
  for (const a of project.actions) {
    const n = a.narrative
    if (!n) continue
    for (const id of n.addSessionFlags ?? []) out.add(id)
    for (const id of n.addRelationshipFlags ?? []) out.add(id)
  }
  for (const r of project.rules) {
    const ne = r.narrativeEffects
    if (!ne) continue
    for (const id of ne.addSessionFlags ?? []) out.add(id)
    for (const id of ne.addRelationshipFlags ?? []) out.add(id)
  }
  return out
}

function requiredLibraryIds(characters: Project['characters']) {
  const traitIds = new Set<string>()
  const interestIds = new Set<string>()
  const preferenceIds = new Set<string>()
  const skillIds = new Set<string>()
  for (const c of characters) {
    for (const t of c.traitAssignments) traitIds.add(t.traitId)
    for (const t of c.interestValues) interestIds.add(t.interestId)
    for (const p of c.socialPreferenceValues) preferenceIds.add(p.preferenceId)
    for (const s of c.skillLevels) skillIds.add(s.skillId)
  }
  return { traitIds, interestIds, preferenceIds, skillIds }
}

function filterCategories(project: Project, usedCategoryIds: Set<string>) {
  return project.categories.filter((c) => usedCategoryIds.has(c.id))
}

function collectUsedCategoryIds(project: Project): Set<string> {
  const used = new Set<string>()
  for (const coll of [
    project.traits,
    project.interests,
    project.preferences,
    project.skills,
    project.actions,
  ] as { categoryId?: string }[][]) {
    for (const item of coll) {
      if (item.categoryId) used.add(item.categoryId)
    }
  }
  return used
}

export function pruneMasterToLite(full: Project): Project {
  const fraction = MASTER_LITE_FRACTION
  const characters = full.characters
  const charIds = new Set(characters.map((c) => c.id))
  const required = requiredLibraryIds(characters)

  const traits = mergeById(
    sampleEvenly(full.traits, fraction),
    full.traits.filter((t) => required.traitIds.has(t.id)),
  )
  const interests = mergeById(
    sampleEvenly(full.interests, fraction),
    full.interests.filter((i) => required.interestIds.has(i.id)),
  )
  const preferences = mergeById(
    sampleEvenly(full.preferences, fraction),
    full.preferences.filter((p) => required.preferenceIds.has(p.id)),
  )
  const skills = mergeById(
    sampleEvenly(full.skills, fraction),
    full.skills.filter((s) => required.skillIds.has(s.id)),
  )

  const enabledActions = full.actions.filter((a) => a.enabled)
  const sampledActions = sampleEvenly(enabledActions, fraction)
  const anchorActions = full.actions.filter((a) =>
    ANCHOR_ACTION_IDS.includes(a.id as (typeof ANCHOR_ACTION_IDS)[number]),
  )
  const actions = mergeById(sampledActions, anchorActions).map((a) => ({
    ...a,
    enabled: true,
  }))
  const actionIds = new Set(actions.map((a) => a.id))

  let narrativeFlags = mergeById(
    sampleEvenly(full.narrativeFlags, fraction),
    full.narrativeFlags.filter((f) =>
      narrativeFlagIdsFromProject({ ...full, actions }).has(f.id),
    ),
  )
  const flagIds = new Set(narrativeFlags.map((f) => f.id))

  let dialogueTemplates = full.dialogueTemplates.filter((d) => {
    if (d.actionId && !actionIds.has(d.actionId)) return false
    if (d.respondsToActionId && !actionIds.has(d.respondsToActionId))
      return false
    return true
  })
  dialogueTemplates = sampleEvenly(dialogueTemplates, fraction)

  const keptLibraryIds = new Set([
    ...traits.map((t) => t.id),
    ...interests.map((i) => i.id),
    ...preferences.map((p) => p.id),
    ...skills.map((s) => s.id),
    ...actionIds,
    ...flagIds,
  ])

  let rules = full.rules.filter((rule) => {
    const refs = new Set<string>()
    collectConditionRefIds(rule.conditions, refs)
    for (const id of refs) {
      if (
        id.startsWith('action_') ||
        id.startsWith('trait_') ||
        id.startsWith('interest_') ||
        id.startsWith('pref_') ||
        id.startsWith('skill_') ||
        id.startsWith('flag_')
      ) {
        if (!keptLibraryIds.has(id)) return false
      }
    }
    if (rule.scope === 'action' || rule.scope === 'turn') {
      // rules tied to actions via conditions often use refId on action tags — skip orphan checks
    }
    return true
  })
  rules = sampleEvenly(rules, fraction)

  const relationships = full.relationships.filter(
    (r) =>
      charIds.has(r.sourceCharacterId) && charIds.has(r.targetCharacterId),
  )

  let draft: Project = {
    ...full,
    traits,
    interests,
    preferences,
    skills,
    actions,
    rules,
    dialogueTemplates,
    narrativeFlags,
    characters,
    relationships,
    categories: full.categories,
    sessions: [],
    turns: [],
    memories: [],
  }

  draft.categories = filterCategories(draft, collectUsedCategoryIds(draft))

  const errors = validateProject(draft).filter((i) => i.severity === 'error')
  if (errors.length > 0) {
    const badRuleIds = new Set(
      errors
        .filter((e) => e.entityType === 'rule')
        .map((e) => e.entityId),
    )
    if (badRuleIds.size > 0) {
      draft = {
        ...draft,
        rules: draft.rules.filter((r) => !badRuleIds.has(r.id)),
      }
    }
  }

  return draft
}