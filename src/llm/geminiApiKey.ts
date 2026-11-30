const STORAGE_KEY = 'ce.geminiApiKey'

export type GeminiApiKeySource = 'settings' | 'env' | 'none'

export function getStoredGeminiApiKey(): string | undefined {
  try {
    const key = localStorage.getItem(STORAGE_KEY)?.trim()
    return key || undefined
  } catch {
    return undefined
  }
}

export function setStoredGeminiApiKey(value: string): void {
  const trimmed = value.trim()
  try {
    if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* private mode / quota */
  }
}

export function getGeminiApiKey(): string | undefined {
  const stored = getStoredGeminiApiKey()
  if (stored) return stored
  const env = import.meta.env.VITE_GEMINI_API_KEY?.trim()
  return env || undefined
}

export function getGeminiApiKeySource(): GeminiApiKeySource {
  if (getStoredGeminiApiKey()) return 'settings'
  if (import.meta.env.VITE_GEMINI_API_KEY?.trim()) return 'env'
  return 'none'
}

export function missingGeminiApiKeyMessage(): string {
  return 'Missing Gemini API key — add it under Settings or set VITE_GEMINI_API_KEY'
}