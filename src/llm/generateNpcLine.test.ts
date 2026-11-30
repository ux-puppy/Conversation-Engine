import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStarterProject, STARTER_IDS } from '../persistence/starterProject'
import { resolvePlayerTurnWithNpcReply } from '../engine/playerTurnWithReply'
import type { ConversationSession } from '../schema/entities'
import { generateNpcLine } from './generateNpcLine'

describe('generateNpcLine', () => {
  const session: ConversationSession = {
    id: 'sess_llm',
    participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan],
    initiatorId: STARTER_IDS.charAlex,
    startedAt: new Date().toISOString(),
    turnIds: [],
    status: 'active',
    narrative: { flags: [] },
  }

  beforeEach(() => {
    localStorage.removeItem('ce.geminiApiKey')
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-key')
  })

  afterEach(() => {
    localStorage.removeItem('ce.geminiApiKey')
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  function npcTurnPair() {
    const project = createStarterProject()
    const result = resolvePlayerTurnWithNpcReply({
      project,
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreet,
      turnIndexStart: 0,
    })
    if (!result.ok) throw new Error('turn failed')
    return {
      project,
      playerTurn: result.turns[0]!,
      npcTurn: result.turns[1]!,
    }
  }

  it('returns ok with sanitized text on success', async () => {
    const { project, playerTurn, npcTurn } = npcTurnPair()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [
            { content: { parts: [{ text: ' "Glad to meet you." ' }] } },
          ],
        }),
      }),
    )

    const result = await generateNpcLine(project, session, npcTurn, playerTurn)
    expect(result).toEqual({ ok: true, text: 'Glad to meet you.' })
  })

  it('returns ok false on HTTP error without throwing', async () => {
    const { project, playerTurn, npcTurn } = npcTurnPair()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        json: async () => ({ error: { message: 'bad key' } }),
      }),
    )

    const result = await generateNpcLine(project, session, npcTurn, playerTurn)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('403')
  })

  it('returns ok false on timeout', async () => {
    const { project, playerTurn, npcTurn } = npcTurnPair()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        (_url, init) =>
          new Promise((_res, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const err = new DOMException('Aborted', 'AbortError')
              reject(err)
            })
          }),
      ),
    )

    vi.useFakeTimers()
    const pending = generateNpcLine(project, session, npcTurn, playerTurn)
    await vi.advanceTimersByTimeAsync(125_000)
    const result = await pending
    vi.useRealTimers()

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.toLowerCase()).toContain('time')
  })

  it('returns ok false when API key missing', async () => {
    vi.stubEnv('VITE_GEMINI_API_KEY', '')
    const { project, playerTurn, npcTurn } = npcTurnPair()
    const result = await generateNpcLine(project, session, npcTurn, playerTurn)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('Missing Gemini API key')
  })
})