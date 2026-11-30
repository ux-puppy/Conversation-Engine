import { describe, expect, it } from 'vitest'
import { createStarterProject } from '../persistence/starterProject'
import { STARTER_IDS } from '../persistence/starterProject'
import { selectDialogueTemplate } from './select'

describe('selectDialogueTemplate', () => {
  const project = createStarterProject()
  const rng = () => 0

  it('uses perform lines for player actions', () => {
    const t = selectDialogueTemplate(
      project.dialogueTemplates,
      STARTER_IDS.actionCompliment,
      'neutral',
      [],
      rng,
      { lineRole: 'perform' },
    )
    expect(t?.text).toContain('great energy')
    expect(t?.text).not.toContain('Thanks')
  })

  it('starter actions have perform templates per tier', () => {
    const actions = project.actions.filter((a) => !a.endsConversation)
    const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
    for (const action of actions) {
      for (const tier of tiers) {
        const t = selectDialogueTemplate(
          project.dialogueTemplates,
          action.id,
          tier,
          action.tags,
          rng,
          { lineRole: 'perform' },
        )
        expect(t, `${action.id} ${tier}`).toBeDefined()
        expect(t!.lineRole ?? 'perform').toBe('perform')
        expect(t!.text).not.toBe('…')
      }
    }
  })

  it('starter player actions have respond coverage per tier', () => {
    const triggers = project.actions.filter((a) => !a.endsConversation)
    const tiers = ['negative', 'neutral', 'positive', 'very_positive'] as const
    for (const trigger of triggers) {
      for (const tier of tiers) {
        const t = selectDialogueTemplate(
          project.dialogueTemplates,
          'action_compliment',
          tier,
          [],
          rng,
          {
            lineRole: 'respond',
            respondToActionId: trigger.id,
          },
        )
        expect(t, `respond to ${trigger.id} ${tier}`).toBeDefined()
        expect(t!.lineRole).toBe('respond')
        expect(t!.text.length).toBeGreaterThan(0)
      }
    }
  })

  it('prefers combined NPC+player respond keys', () => {
    const t = selectDialogueTemplate(
      project.dialogueTemplates,
      STARTER_IDS.actionShareFeeling,
      'positive',
      [],
      rng,
      {
        lineRole: 'respond',
        respondToActionId: STARTER_IDS.actionCompliment,
      },
    )
    expect(t?.actionId).toBe(STARTER_IDS.actionShareFeeling)
    expect(t?.respondsToActionId).toBe(STARTER_IDS.actionCompliment)
    expect(t?.text).toMatch(/honest|share/i)
  })

  it('uses respond lines matched to last player action', () => {
    const t = selectDialogueTemplate(
      project.dialogueTemplates,
      STARTER_IDS.actionCompliment,
      'neutral',
      [],
      rng,
      {
        lineRole: 'respond',
        respondToActionId: STARTER_IDS.actionGreet,
      },
    )
    expect(t?.text).toMatch(/hello|hey/i)
    expect(t?.respondsToActionId).toBe(STARTER_IDS.actionGreet)
  })
})