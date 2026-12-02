import type { DialogueLine } from '../schema/entities'
import type { EvalContext } from '../engine/conditions'
import { repetitionBlockReason } from '../engine/repetition'

export function validateLine(
  line: DialogueLine,
  ctx: EvalContext,
  actId: string,
): string | null {
  const act = ctx.project.dialogueActs.find((a) => a.id === actId)
  if (!act) return 'Unknown dialogue act.'
  const repeat = repetitionBlockReason(act, ctx)
  if (repeat) return repeat
  if (line.text.trim().length === 0 && !line.isFallback) {
    return 'Empty dialogue line.'
  }
  return null
}