import type { ConversationSession, ConversationTurn, Project } from '../schema/entities'
import { buildNpcPrompt } from './buildNpcPrompt'
import { GEMINI_REQUEST_TIMEOUT_MS, geminiGenerateContent } from './gemini'
import {
  getGeminiApiKey,
  missingGeminiApiKeyMessage,
} from './geminiApiKey'
import {
  geminiModelsToTry,
  isGeminiModelNotFoundError,
} from './geminiModels'
import {
  getLlmUnavailableReason,
  resolvedLlmSettings,
} from './llmAvailability'
import { sanitizeLine } from './sanitizeLine'

export {
  getLlmUnavailableReason,
  isLlmAvailable,
  resolvedLlmSettings,
} from './llmAvailability'

export { getGeminiApiKey, getGeminiApiKeySource, getStoredGeminiApiKey, setStoredGeminiApiKey } from './geminiApiKey'
export type { GeminiApiKeySource } from './geminiApiKey'

export type GenerateNpcLineResult =
  | { ok: true; text: string }
  | { ok: false; error: string }

function formatGeminiError(e: unknown): string {
  const raw = e instanceof Error ? `${e.name}: ${e.message}` : String(e)
  if (/abort/i.test(raw)) return 'Gemini request timed out'
  return e instanceof Error ? e.message : String(e)
}

async function callGeminiForNpcLine(
  project: Project,
  session: ConversationSession,
  npcTurn: ConversationTurn,
  playerTurn: ConversationTurn,
): Promise<GenerateNpcLineResult> {
  try {
    const apiKey = getGeminiApiKey()
    if (!apiKey) return { ok: false, error: missingGeminiApiKeyMessage() }
    const block = getLlmUnavailableReason(project)
    if (block) return { ok: false, error: block }

    const { systemInstruction, contents } = buildNpcPrompt(
      project,
      session,
      npcTurn,
      playerTurn,
    )
    const llm = resolvedLlmSettings(project)

    const controller = new AbortController()
    const timeout = setTimeout(
      () => controller.abort(),
      GEMINI_REQUEST_TIMEOUT_MS,
    )

    const models = geminiModelsToTry(llm.model)
    let raw: string | undefined
    try {
      for (let i = 0; i < models.length; i++) {
        const model = models[i]!
        try {
          raw = await geminiGenerateContent({
            model,
            apiKey,
            systemInstruction,
            contents,
            temperature: llm.temperature,
            maxOutputTokens: llm.maxOutputTokens,
            signal: controller.signal,
          })
          break
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          const hasNext = i < models.length - 1
          if (hasNext && isGeminiModelNotFoundError(msg)) continue
          throw e
        }
      }
      if (!raw) throw new Error('Gemini: no model produced a response')
    } finally {
      clearTimeout(timeout)
    }

    const text = sanitizeLine(raw)
    if (!text) return { ok: false, error: 'Model returned empty dialogue' }
    return { ok: true, text }
  } catch (e) {
    return { ok: false, error: formatGeminiError(e) }
  }
}

export async function generateNpcLine(
  project: Project,
  session: ConversationSession,
  npcTurn: ConversationTurn,
  playerTurn: ConversationTurn,
): Promise<GenerateNpcLineResult> {
  let last = await callGeminiForNpcLine(project, session, npcTurn, playerTurn)
  if (last.ok) return last
  if (/timed out/i.test(last.error)) {
    last = await callGeminiForNpcLine(project, session, npcTurn, playerTurn)
  }
  return last
}

/** Short ping for Settings "Test connection". */
export async function testGeminiConnection(project: Project): Promise<GenerateNpcLineResult> {
  try {
    const apiKey = getGeminiApiKey()
    if (!apiKey) return { ok: false, error: missingGeminiApiKeyMessage() }
    const llm = resolvedLlmSettings(project)
    const controller = new AbortController()
    const timeout = setTimeout(
      () => controller.abort(),
      GEMINI_REQUEST_TIMEOUT_MS,
    )
    try {
      const raw = await geminiGenerateContent({
        model: geminiModelsToTry(llm.model)[0]!,
        apiKey,
        systemInstruction:
          'Reply with exactly one short word confirming you are reachable.',
        contents: [{ role: 'user', parts: [{ text: 'Ping.' }] }],
        temperature: 0,
        maxOutputTokens: 64,
        signal: controller.signal,
      })
      const text = sanitizeLine(raw) ?? raw.trim()
      if (!text) return { ok: false, error: 'Empty response' }
      return { ok: true, text }
    } finally {
      clearTimeout(timeout)
    }
  } catch (e) {
    const raw =
      e instanceof Error ? `${e.name}: ${e.message}` : String(e)
    const message = /abort/i.test(raw)
      ? 'Gemini request timed out'
      : e instanceof Error
        ? e.message
        : String(e)
    return { ok: false, error: message }
  }
}