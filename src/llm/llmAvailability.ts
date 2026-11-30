import type { Project } from '../schema/entities'
import { LlmSettingsSchema } from '../schema/entities'
import { normalizeGeminiModelId } from './geminiModels'
import { getGeminiApiKey } from './geminiApiKey'

export function resolvedLlmSettings(project: Project) {
  const llm = LlmSettingsSchema.parse(project.settings.llm ?? {})
  return {
    ...llm,
    model: normalizeGeminiModelId(llm.model),
  }
}

/** Why AI dialogue is off, or null if it should run. */
export function getLlmUnavailableReason(project: Project): string | null {
  if (!getGeminiApiKey()) {
    return 'Add a Gemini API key under Project Settings → AI dialogue.'
  }
  const llm = resolvedLlmSettings(project)
  if (!llm.enabled) {
    return 'Turn on AI replies (switch in the chat header or Project Settings → AI dialogue).'
  }
  if (project.settings.deterministicMode) {
    return 'Turn off Deterministic mode in Project Settings (it disables AI lines).'
  }
  return null
}

export function isLlmAvailable(project: Project): boolean {
  return getLlmUnavailableReason(project) === null
}

/** Hide turn-level AI errors when the user simply has replies turned off. */
export function shouldShowLlmTurnError(
  error: string | undefined,
  project?: Project,
): boolean {
  if (!error?.trim()) return false
  if (error.includes('Turn on AI replies')) return false
  if (project && !resolvedLlmSettings(project).enabled) return false
  return true
}