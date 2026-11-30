import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { evaluateCondition, evaluateEligibility } from './conditions'

describe('narrative conditions', () => {
  const project = createStarterProject()
  const alex = project.characters.find((c) => c.id === STARTER_IDS.charAlex)!
  const jordan = project.characters.find((c) => c.id === STARTER_IDS.charJordan)!
  const rel = project.relationships.find((r) => r.id === 'rel_alex_jordan')!

  it('topicInterest matches session topic', () => {
    const ok = evaluateCondition(
      {
        type: 'leaf',
        who: 'actor',
        subject: 'topicInterest',
        refId: STARTER_IDS.interestMusic,
        comparator: 'eq',
        value: STARTER_IDS.interestMusic,
      },
      {
        project,
        actor: alex,
        target: jordan,
        relationshipAb: rel,
        relationshipBa: rel,
        sessionNarrative: {
          topicInterestId: STARTER_IDS.interestMusic,
          flags: [],
        },
      },
    )
    expect(ok).toBe(true)
  })

  it('relationshipFlag unlocks propose collab without talk', () => {
    const action = project.actions.find(
      (a) => a.id === STARTER_IDS.actionProposeCollab,
    )!
    const result = evaluateEligibility(action, {
      project,
      actor: alex,
      target: jordan,
      relationshipAb: rel,
      relationshipBa: rel,
      sessionNarrative: { flags: [] },
      sessionTurns: [],
      currentActionId: STARTER_IDS.actionProposeCollab,
    })
    expect(result.eligible).toBe(true)
  })

  it('sessionAction requires prior talk in same session', () => {
    const rel2 = { ...rel, narrativeFlags: [] as string[], trust: 40 }
    const afterTalk = evaluateEligibility(
      project.actions.find((a) => a.id === STARTER_IDS.actionProposeCollab)!,
      {
        project,
        actor: alex,
        target: jordan,
        relationshipAb: rel2,
        relationshipBa: rel2,
        sessionNarrative: { flags: [STARTER_IDS.nflagMusicThread] },
        sessionTurns: [
          {
            id: 't1',
            sessionId: 's1',
            actorId: alex.id,
            targetId: jordan.id,
            actionId: STARTER_IDS.actionTalkInstruments,
            score: 70,
            outcomeTier: 'positive',
            renderedDialogue: 'hi',
            scoreBreakdown: [],
            matchedRuleIds: [],
            stateChanges: [],
            timestamp: new Date().toISOString(),
          },
        ],
        currentActionId: STARTER_IDS.actionProposeCollab,
      },
    )
    expect(afterTalk.eligible).toBe(true)
  })
})