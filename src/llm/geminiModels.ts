/** Map retired / bad model ids to a supported default. */
export const RETIRED_GEMINI_MODELS: Record<string, string> = {
  'gemini-2.5-flash': 'gemini-3.8-flash',
  'gemini-2.0-flash': 'gemini-3.8-flash',
  'gemini-2.0-flash-lite': 'gemini-3.8-flash',
}

export const GEMINI_MODEL_FALLBACKS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-2.0-flash-lite',
] as const

export function normalizeGeminiModelId(model: string): string {
  const trimmed = model.trim()
  return RETIRED_GEMINI_MODELS[trimmed] ?? trimmed
}

export function geminiModelsToTry(primary: string): string[] {
  const first = normalizeGeminiModelId(primary)
  const rest = GEMINI_MODEL_FALLBACKS.filter((m) => m !== first)
  return [first, ...rest]
}

export function isGeminiModelNotFoundError(message: string): boolean {
  return /404|not found|no longer available|is not supported/i.test(message)
}