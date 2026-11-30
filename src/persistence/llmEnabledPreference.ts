import type { Project } from '../schema/entities'

const LLM_REPLIES_ENABLED_KEY = 'ce.llm.repliesEnabled'

/** Last AI toggle from the dock or Settings (null if never set). */
export function readLlmRepliesEnabledPreference(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const v = localStorage.getItem(LLM_REPLIES_ENABLED_KEY)
    if (v === 'true') return true
    if (v === 'false') return false
  } catch {
    /* ignore */
  }
  return null
}

export function writeLlmRepliesEnabledPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(LLM_REPLIES_ENABLED_KEY, String(enabled))
  } catch {
    /* ignore */
  }
}

export function applyLlmRepliesEnabledPreference(project: Project): Project {
  const pref = readLlmRepliesEnabledPreference()
  if (pref === null) return project
  return {
    ...project,
    settings: {
      ...project.settings,
      llm: {
        ...project.settings.llm,
        enabled: pref,
      },
    },
  }
}

export function patchLlmRepliesEnabled(
  patchProject: (fn: (p: Project) => void) => void,
  enabled: boolean,
): void {
  writeLlmRepliesEnabledPreference(enabled)
  patchProject((p) => {
    p.settings.llm.enabled = enabled
  })
}

export function defaultLlmRepliesEnabled(): boolean {
  return readLlmRepliesEnabledPreference() ?? false
}