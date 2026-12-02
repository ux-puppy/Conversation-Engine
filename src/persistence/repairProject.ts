import type { Project } from '../schema/entities'
import { migrateCharacterIdentityFields } from '../schema/characterIdentity'
import { applyLlmRepliesEnabledPreference } from './llmEnabledPreference'
import { ensureProjectIdentityLibraries } from './defaults/buildIdentityLibraries'
import { normalizeGeminiModelId } from '../llm/geminiModels'
import { LlmSettingsSchema, SCHEMA_VERSION } from '../schema/entities'
import { normalizeEmotionalState } from '../lib/emotionalFeelings'
import { ensureProjectFeelingStats } from './syncFeelingStats'
import { ensureProjectSkillCategories } from './syncSkillCategories'
import { ensureProjectRelationshipProperties } from './syncRelationshipProperties'
import { MoodThresholdsSchema } from '../schema/entities'
import { createStarterProject } from './starterProject'

function ensureLlmSettings(project: Project): Project {
  const parsed = LlmSettingsSchema.safeParse(project.settings.llm)
  const llm = parsed.success ? parsed.data : LlmSettingsSchema.parse({})
  const normalizedModel = normalizeGeminiModelId(llm.model)
  if (normalizedModel !== llm.model) {
    return {
      ...project,
      settings: {
        ...project.settings,
        llm: { ...llm, model: normalizedModel },
      },
    }
  }
  if (!parsed.success) {
    return {
      ...project,
      settings: { ...project.settings, llm },
    }
  }
  return project
}

function repairHardBreak(project: Project): Project {
  let p = { ...createStarterProject(), id: project.id, name: project.name }
  p = {
    ...p,
    createdAt: project.createdAt,
    updatedAt: new Date().toISOString(),
    origin: project.origin === 'custom' ? 'custom' : p.origin,
  }
  return p
}

/** Schema migrations on load. v18 is a hard break to planner-driven dialogue. */
export function repairLegacyProject(project: Project): Project {
  const version = project.schemaVersion ?? 1
  if (version < SCHEMA_VERSION) {
    return repairHardBreak(project)
  }

  let p = project
  const libs = ensureProjectIdentityLibraries(p)
  p = { ...p, ...libs }
  p = ensureProjectSkillCategories(p)
  p = ensureProjectFeelingStats(p)
  p = ensureProjectRelationshipProperties(p)

  p = {
    ...p,
    settings: {
      ...p.settings,
      moodThresholds: MoodThresholdsSchema.parse(p.settings.moodThresholds),
    },
    characters: p.characters.map((c) =>
      migrateCharacterIdentityFields({
        ...c,
        emotionalState: normalizeEmotionalState(c.emotionalState, p),
      }),
    ),
  }

  p = ensureLlmSettings(p)
  p = applyLlmRepliesEnabledPreference(p)

  if (p.schemaVersion < SCHEMA_VERSION) {
    p = { ...p, schemaVersion: SCHEMA_VERSION }
  }

  return p
}