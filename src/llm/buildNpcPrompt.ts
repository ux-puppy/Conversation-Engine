import { getSessionTurns } from '../engine/context'
import { currentImportance } from '../engine/memory'
import { ensureRelationships } from '../engine/effects'
import { resolveTopicLabel } from '../engine/topic'
import type {
  ConversationSession,
  ConversationTurn,
  OutcomeTier,
  Project,
} from '../schema/entities'
import type { GeminiContent } from './gemini'

const TIER_TONE: Record<OutcomeTier, string> = {
  negative: 'curt, uncomfortable, guarded, or dismissive',
  neutral: 'matter-of-fact, mild, neither warm nor cold',
  positive: 'warm, engaged, and cooperative',
  very_positive: 'warm, delighted, openly pleased, or enthusiastic',
}

function lineForTranscript(turn: ConversationTurn): string {
  if (turn.dialogueSource === 'llm_pending') {
    return turn.templateDialogue ?? turn.renderedDialogue
  }
  return turn.renderedDialogue
}

function clip(text: string, max: number): string {
  const t = text.trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1).trim()}…`
}

function isSpeakingStyleTrait(
  project: Project,
  traitId: string,
): boolean {
  const trait = project.traits.find((t) => t.id === traitId)
  if (!trait) return false
  const name = trait.name.toLowerCase()
  const cat = trait.categoryId
    ? project.categories.find((c) => c.id === trait.categoryId)?.name.toLowerCase() ??
      ''
    : ''
  return (
    name.includes('speaking') ||
    name.includes('speech') ||
    cat.includes('speaking') ||
    cat.includes('style')
  )
}

export function buildNpcPrompt(
  project: Project,
  session: ConversationSession,
  npcTurn: ConversationTurn,
  playerTurn: ConversationTurn,
): { systemInstruction: string; contents: GeminiContent[] } {
  const npc = project.characters.find((c) => c.id === npcTurn.actorId)
  const player = project.characters.find((c) => c.id === playerTurn.actorId)
  if (!npc || !player) {
    throw new Error('Missing participants for NPC prompt')
  }

  const rels = ensureRelationships(project, npc.id, player.id)
  const relToPlayer = rels.ab

  const traitLines = [...npc.traitAssignments]
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 10)
    .map((a) => {
      const def = project.traits.find((t) => t.id === a.traitId)
      if (!def || !def.enabled) return null
      const style = isSpeakingStyleTrait(project, def.id)
      const suffix = style ? ' (speaking style)' : ''
      const desc = clip(def.description, 80)
      return `- ${def.name} (${a.strength}/5)${suffix}${desc ? `: ${desc}` : ''}`
    })
    .filter((x): x is string => Boolean(x))

  const topSkills = [...npc.skillLevels]
    .map((s) => ({
      name: project.skills.find((sk) => sk.id === s.skillId)?.name ?? s.skillId,
      level: s.level,
    }))
    .sort((a, b) => b.level - a.level)
    .slice(0, 4)

  const topPrefs = [...npc.socialPreferenceValues]
    .map((p) => ({
      name:
        project.preferences.find((pr) => pr.id === p.preferenceId)?.name ??
        p.preferenceId,
      value: p.value,
    }))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 4)

  const memories = project.memories
    .filter(
      (m) =>
        m.ownerCharacterId === npc.id &&
        m.relatedCharacterId === player.id,
    )
    .map((m) => ({ m, imp: currentImportance(m) }))
    .sort((a, b) => b.imp - a.imp)
    .slice(0, 5)
    .map(({ m, imp }) => `- (${imp.toFixed(1)} imp) ${m.content}`)

  const flagNames = relToPlayer.narrativeFlags
    .map((id) => project.narrativeFlags.find((f) => f.id === id)?.name ?? id)
    .slice(0, 8)

  const npcAction = project.actions.find((a) => a.id === npcTurn.actionId)
  const playerAction = project.actions.find((a) => a.id === playerTurn.actionId)

  const topicLabel = npcAction
    ? resolveTopicLabel(project, session, npcAction)
  : playerAction
      ? resolveTopicLabel(project, session, playerAction)
      : 'the conversation'

  const { mood, energy, socialBattery } = npc.emotionalState
  const llm = project.settings.llm

  const systemParts = [
    `You write dialogue for ${npc.name}, a character in a social simulation.`,
    '',
    'Character:',
    `- Name: ${npc.name}`,
    npc.age != null ? `- Age: ${npc.age}` : '',
    npc.pronouns ? `- Pronouns: ${npc.pronouns}` : '',
    npc.description ? `- About: ${clip(npc.description, 240)}` : '',
    '',
    'Traits:',
    ...(traitLines.length ? traitLines : ['- (none listed)']),
    '',
    'Top skills:',
    ...(topSkills.length
      ? topSkills.map((s) => `- ${s.name}: ${s.level}`)
      : ['- (none)']),
    '',
    'Social preferences:',
    ...(topPrefs.length
      ? topPrefs.map((p) => `- ${p.name}: ${p.value}`)
      : ['- (none)']),
    '',
    `Current state: mood ${mood}, energy ${energy}, social battery ${socialBattery}.`,
    '',
    `Relationship toward ${player.name}:`,
    `- Affinity ${relToPlayer.affinity}, trust ${relToPlayer.trust}, familiarity ${relToPlayer.familiarity}.`,
    flagNames.length
      ? `- Relationship flags: ${flagNames.join(', ')}.`
      : '- No special relationship flags.',
    '',
    'Memories about the player:',
    ...(memories.length ? memories : ['- (none yet)']),
    '',
    `Conversation topic: ${topicLabel}.`,
    '',
    'Output rules:',
    '- Reply with ONE spoken line in first person.',
    '- 1–2 sentences, under about 40 words.',
    '- No stage directions, asterisks, quotation marks, speaker name prefix, or emojis.',
    '- Do not repeat the template line verbatim; match its intent and the chosen action.',
  ]

  if (llm.styleNotes.trim()) {
    systemParts.push('', 'Style notes from the author:', llm.styleNotes.trim())
  }

  const sessionTurns = getSessionTurns(project, session.id)
  const npcIdx = sessionTurns.findIndex((t) => t.id === npcTurn.id)
  const prior =
    npcIdx >= 0 ? sessionTurns.slice(0, npcIdx) : sessionTurns.filter((t) => t.id !== npcTurn.id)
  const history = prior.slice(-llm.historyTurns)

  const transcript = history
    .map((t) => {
      const name =
        project.characters.find((c) => c.id === t.actorId)?.name ?? 'Someone'
      return `${name}: ${lineForTranscript(t)}`
    })
    .join('\n')

  const templateRef =
    npcTurn.templateDialogue ?? npcTurn.renderedDialogue

  const userText = [
    transcript ? `Recent transcript:\n${transcript}` : 'Recent transcript: (start of chat)',
    '',
    `Player's latest move: "${playerAction?.name ?? 'Action'}" — they said: "${lineForTranscript(playerTurn)}"`,
    '',
    `Your chosen reply action: "${npcAction?.name ?? 'Reply'}" — ${clip(npcAction?.description ?? 'Respond in character.', 200)}`,
    '',
    `Outcome tone (${npcTurn.outcomeTier}): ${TIER_TONE[npcTurn.outcomeTier]}.`,
    '',
    `Template line (intent reference only, do not copy): "${templateRef}"`,
    '',
    'Write your single spoken line now:',
  ].join('\n')

  return {
    systemInstruction: systemParts.filter(Boolean).join('\n'),
    contents: [{ role: 'user', parts: [{ text: userText }] }],
  }
}

export type NpcPromptPayload = ReturnType<typeof buildNpcPrompt>

export function formatNpcPromptForCopy(prompt: NpcPromptPayload): string {
  const user = prompt.contents[0]?.parts[0]?.text ?? ''
  return `=== System ===\n${prompt.systemInstruction}\n\n=== User ===\n${user}`
}