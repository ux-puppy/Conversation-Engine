export const GEMINI_REQUEST_TIMEOUT_MS = 60_000

const MIN_DIALOGUE_OUTPUT_TOKENS = 512

function buildGenerationConfig(
  model: string,
  temperature: number,
  maxOutputTokens: number,
) {
  const tokens = Math.max(maxOutputTokens, MIN_DIALOGUE_OUTPUT_TOKENS)
  const base = { temperature, maxOutputTokens: tokens }
  if (/gemini-3/i.test(model)) {
    return {
      ...base,
      thinkingConfig: {
        thinkingLevel: 'MINIMAL',
        includeThoughts: false,
      },
    }
  }
  return base
}

export type GeminiContent = {
  role?: 'user' | 'model'
  parts: { text: string }[]
}

export async function geminiGenerateContent({
  model,
  apiKey,
  systemInstruction,
  contents,
  temperature,
  maxOutputTokens,
  signal,
}: {
  model: string
  apiKey: string
  systemInstruction: string
  contents: GeminiContent[]
  temperature: number
  maxOutputTokens: number
  signal?: AbortSignal
}): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const baseBody = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: buildGenerationConfig(model, temperature, maxOutputTokens),
  }

  let res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(baseBody),
    signal,
  })

  if (!res.ok && 'thinkingConfig' in baseBody.generationConfig) {
    let detail = res.statusText
    try {
      const body = (await res.json()) as { error?: { message?: string } }
      if (body.error?.message) detail = body.error.message
    } catch {
      /* ignore */
    }
    if (res.status === 400 && /thinking/i.test(detail)) {
      const { thinkingConfig: _ignored, ...generationConfig } = {
        ...baseBody.generationConfig,
      }
      void _ignored
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({ ...baseBody, generationConfig }),
        signal,
      })
    }
  }

  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = (await res.json()) as { error?: { message?: string } }
      if (body.error?.message) detail = body.error.message
    } catch {
      /* ignore */
    }
    throw new Error(`Gemini HTTP ${res.status}: ${detail}`)
  }

  const data = (await res.json()) as {
    candidates?: {
      finishReason?: string
      content?: { parts?: { text?: string; thought?: boolean }[] }
    }[]
  }
  const candidate = data.candidates?.[0]
  if (!candidate) throw new Error('Gemini returned no candidates')

  const finish = candidate.finishReason
  if (finish === 'SAFETY') {
    throw new Error('Gemini blocked the response (safety filters)')
  }

  const parts = candidate.content?.parts ?? []
  let text = parts
    .filter((p) => p.text && !p.thought)
    .map((p) => p.text!)
    .join('')
    .trim()

  if (!text) {
    text = parts
      .map((p) => p.text ?? '')
      .join('')
      .trim()
  }

  if (!text) {
    throw new Error(
      `Gemini returned no text${finish ? ` (${finish})` : ''} — try increasing max output tokens or another model`,
    )
  }
  return text
}