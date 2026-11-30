import type { Project } from '../schema/entities'
import { RETIRED_GEMINI_MODELS } from '../llm/geminiModels'
import { LlmSettingsSchema, SCHEMA_VERSION } from '../schema/entities'
import { STARTER_IDS, buildStarterDialogue } from './starterProject'

function isStarterOrigin(project: Project): boolean {
  return (
    project.origin === 'starter' ||
    (project.schemaVersion < 4 &&
      (project.id === 'project_starter' || project.name === 'Starter Project'))
  )
}

function isMasterOrigin(project: Project): boolean {
  return (
    project.origin === 'master' ||
    project.origin === 'master_lite' ||
    project.id === 'project_master_library' ||
    project.id === 'project_master_lite' ||
    project.name === 'Social Simulation Master Library' ||
    project.name === 'Master Library (Lite · tune)'
  )
}

function migrateV2(project: Project): Project {
  const hasRespond = project.dialogueTemplates.some(
    (t) => t.lineRole === 'respond',
  )
  const needsInitiative = project.actions.some(
    (a) =>
      a.id === STARTER_IDS.actionGreet && !a.tags.includes('initiative'),
  )
  let next = { ...project }
  if (!hasRespond && isStarterOrigin(project)) {
    next = { ...next, dialogueTemplates: buildStarterDialogue() }
  }
  if (needsInitiative && isStarterOrigin(project)) {
    next = {
      ...next,
      actions: next.actions.map((a) => {
        if (
          a.id === STARTER_IDS.actionGreet ||
          a.id === STARTER_IDS.actionAskInterests
        ) {
          const tags = new Set(a.tags)
          tags.add('initiative')
          return { ...a, tags: [...tags] }
        }
        return a
      }),
    }
  }
  return next
}

function migrateV3(project: Project): Project {
  return {
    ...project,
    narrativeFlags: project.narrativeFlags ?? [],
    sessions: project.sessions.map((s) => ({
      ...s,
      narrative: s.narrative ?? { flags: [] },
    })),
    relationships: project.relationships.map((r) => ({
      ...r,
      narrativeFlags: r.narrativeFlags ?? [],
    })),
  }
}

function migrateV4(project: Project): Project {
  const origin = isStarterOrigin(project)
    ? 'starter'
    : isMasterOrigin(project)
      ? 'master'
      : (project.origin ?? 'custom')
  const rules = project.rules.map((r) => {
    const scope =
      (r as { scope: string }).scope === 'action' ? 'turn' : r.scope
    return { ...r, scope }
  })
  const caps = project.settings.componentCaps
  return {
    ...project,
    origin,
    schemaVersion: 4,
    rules,
    settings: {
      ...project.settings,
      scoringPerspective: project.settings.scoringPerspective ?? 'target',
      componentCaps: {
        ...caps,
        ruleModifiers: caps.ruleModifiers ?? 10,
        memory: caps.memory ?? 6,
      },
    },
    traits: project.traits.map((t) => ({
      ...t,
      modifiers: t.modifiers.map((m) => ({
        ...m,
        appliesToTags: m.appliesToTags ?? [],
      })),
    })),
  }
}

function ensureLlmSettings(project: Project): Project {
  const raw = { ...(project.settings.llm ?? {}) }
  const legacyModel = (raw as { model?: string }).model
  if (legacyModel && RETIRED_GEMINI_MODELS[legacyModel]) {
    raw.model = RETIRED_GEMINI_MODELS[legacyModel]
  }
  const llm = LlmSettingsSchema.parse(raw)
  return {
    ...project,
    settings: { ...project.settings, llm },
  }
}

/** Ordered schema migrations on load. */
export function repairLegacyProject(project: Project): Project {
  let p = project
  const version = p.schemaVersion ?? 1

  if (version < 2) p = migrateV2(p)
  if (version < 3) p = migrateV3(p)
  if (version < 4) p = migrateV4(p)

  if (p.schemaVersion < SCHEMA_VERSION) {
    p = { ...p, schemaVersion: SCHEMA_VERSION }
  }

  return ensureLlmSettings(p)
}