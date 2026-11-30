import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { resolvePlayerTurnWithNpcReply } from './playerTurnWithReply'
import { resolveTurn } from './resolveTurn'
import { scoreToTier, clampScore } from './tiers'

describe('tiers', () => {
  it('clamps score to 0-100', () => {
    expect(clampScore(-5)).toBe(0)
    expect(clampScore(150)).toBe(100)
  })

  it('maps tiers from settings', () => {
    const p = createStarterProject()
    expect(scoreToTier(20, p)).toBe('negative')
    expect(scoreToTier(50, p)).toBe('neutral')
    expect(scoreToTier(70, p)).toBe('positive')
    expect(scoreToTier(90, p)).toBe('very_positive')
  })
})

describe('resolveTurn', () => {
  const base = createStarterProject()
  base.settings.deterministicMode = true

  it('resolves a joke with different scores when target humour pref changes', () => {
    const session = {
      id: 'test_sess',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }

    const low = structuredClone(base)
    const high = structuredClone(base)
    const j = high.characters.find((c) => c.id === STARTER_IDS.charJordan)!
    const pref = j.socialPreferenceValues.find(
      (p) => p.preferenceId === STARTER_IDS.prefHumour,
    )
    if (pref) pref.value = 3
    const jLow = low.characters.find((c) => c.id === STARTER_IDS.charJordan)!
    const prefLow = jLow.socialPreferenceValues.find(
      (p) => p.preferenceId === STARTER_IDS.prefHumour,
    )
    if (prefLow) prefLow.value = -3

    const rLow = resolveTurn({
      project: low,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionJoke,
      turnIndex: 0,
    })
    const rHigh = resolveTurn({
      project: high,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionJoke,
      turnIndex: 0,
    })
    expect(rLow.ok && rHigh.ok).toBe(true)
    if (rLow.ok && rHigh.ok) {
      expect(rHigh.turn.score).toBeGreaterThan(rLow.turn.score)
    }
  })

  it('is deterministic when mode on', () => {
    const session = {
      id: 'det_sess',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
    const a = resolveTurn({
      project: base,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreet,
      turnIndex: 0,
    })
    const b = resolveTurn({
      project: base,
      session,
      actorId: STARTER_IDS.charAlex,
      targetId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreet,
      turnIndex: 0,
    })
    expect(a.ok && b.ok).toBe(true)
    if (a.ok && b.ok) expect(a.turn.score).toBe(b.turn.score)
  })
})

describe('narrative topic', () => {
  it('talk instruments renders Music as topic', () => {
    const project = createStarterProject()
    project.settings.deterministicMode = true
    const session = {
      id: 'music_topic',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
    const result = resolvePlayerTurnWithNpcReply({
      project,
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionTalkInstruments,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.turns[0]!.renderedDialogue).toContain('Music')
      expect(result.updatedSession.narrative?.topicInterestId).toBe(
        STARTER_IDS.interestMusic,
      )
    }
  })
})

describe('resolvePlayerTurnWithNpcReply', () => {
  const dialogueActions = createStarterProject().actions.filter(
    (a) => !a.endsConversation,
  )

  it('never renders ellipsis NPC lines on starter greet flow', () => {
    const project = createStarterProject()
    project.settings.deterministicMode = true
    const session = {
      id: 'no_ellipsis',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
  const result = resolvePlayerTurnWithNpcReply({
      project,
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreet,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      const npcTurn = result.turns[1]
      expect(npcTurn?.renderedDialogue).toBeDefined()
      expect(npcTurn!.renderedDialogue).not.toBe('…')
    }
  })

  it.each(dialogueActions.map((a) => [a.name, a.id] as const))(
    'NPC reply has dialogue after player %s',
    (_name, actionId) => {
      const project = createStarterProject()
      project.settings.deterministicMode = true
      const session = {
        id: `ellipsis_${actionId}`,
        participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
          string,
          string,
        ],
        initiatorId: STARTER_IDS.charAlex,
        startedAt: new Date().toISOString(),
        turnIds: [],
        status: 'active' as const,
        narrative: { flags: [] },
      }
      const result = resolvePlayerTurnWithNpcReply({
        project,
        session,
        playerId: STARTER_IDS.charAlex,
        npcId: STARTER_IDS.charJordan,
        actionId,
        turnIndexStart: 0,
      })
      expect(result.ok).toBe(true)
      if (result.ok && result.turns.length > 1) {
        expect(result.turns[1]!.renderedDialogue).not.toBe('…')
      }
    },
  )

  it('adds an NPC reply turn after the player acts', () => {
    const project = createStarterProject()
    project.settings.deterministicMode = true
    const session = {
      id: 'reply_sess',
      participantIds: [STARTER_IDS.charAlex, STARTER_IDS.charJordan] as [
        string,
        string,
      ],
      initiatorId: STARTER_IDS.charAlex,
      startedAt: new Date().toISOString(),
      turnIds: [],
      status: 'active' as const,
      narrative: { flags: [] },
    }
    const result = resolvePlayerTurnWithNpcReply({
      project,
      session,
      playerId: STARTER_IDS.charAlex,
      npcId: STARTER_IDS.charJordan,
      actionId: STARTER_IDS.actionGreet,
      turnIndexStart: 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.turns.length).toBe(2)
      expect(result.turns[0]!.actorId).toBe(STARTER_IDS.charAlex)
      expect(result.turns[1]!.actorId).toBe(STARTER_IDS.charJordan)
    }
  })
})