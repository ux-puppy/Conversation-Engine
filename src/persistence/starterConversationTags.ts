import { followsTag } from '../dialogue/conversationFlow'
import { STARTER_IDS } from './starterIds'
import type { ActionDefinition } from '../schema/entities'

/** tags `follows:<actionId>` so the simulation can suggest replies after that move. */
export function enrichStarterActionsForReplies(
  actions: ActionDefinition[],
): ActionDefinition[] {
  const byId = new Map(actions.map((a) => [a.id, { ...a, tags: [...a.tags] }]))

  function addFollows(actionId: string, triggerIds: string[]) {
    const a = byId.get(actionId)
    if (!a) return
    const tags = new Set(a.tags)
    tags.add('reactive')
    for (const tid of triggerIds) tags.add(followsTag(tid))
    a.tags = [...tags]
  }

  const greet = [STARTER_IDS.actionGreetFlat, STARTER_IDS.actionGreetWarm]
  const social = [
    ...greet,
    STARTER_IDS.actionCompliment,
    STARTER_IDS.actionAskInterests,
    STARTER_IDS.actionTalkAbout,
  ]

  addFollows(STARTER_IDS.actionCompliment, social)
  addFollows(STARTER_IDS.actionJoke, [
    ...social,
    STARTER_IDS.actionJoke,
    STARTER_IDS.actionFlirt,
  ])
  addFollows(STARTER_IDS.actionAskInterests, [
    ...greet,
    STARTER_IDS.actionTalkAbout,
    STARTER_IDS.actionCompliment,
    STARTER_IDS.actionShareFeeling,
  ])
  addFollows(STARTER_IDS.actionTalkAbout, [
    STARTER_IDS.actionAskInterests,
    STARTER_IDS.actionTalkInstruments,
    STARTER_IDS.actionCompliment,
    ...greet,
  ])
  addFollows(STARTER_IDS.actionShareFeeling, [
    STARTER_IDS.actionCompliment,
    STARTER_IDS.actionAskInterests,
    STARTER_IDS.actionShareFeeling,
    STARTER_IDS.actionJoke,
  ])
  addFollows(STARTER_IDS.actionFlirt, [
    STARTER_IDS.actionCompliment,
    STARTER_IDS.actionFlirt,
    STARTER_IDS.actionJoke,
    ...greet,
  ])
  addFollows(STARTER_IDS.actionDisagree, [
    STARTER_IDS.actionDisagree,
    STARTER_IDS.actionShareFeeling,
    STARTER_IDS.actionTalkAbout,
  ])
  addFollows(STARTER_IDS.actionTalkInstruments, [
    STARTER_IDS.actionAskInterests,
    STARTER_IDS.actionTalkAbout,
    STARTER_IDS.actionAskPiece,
  ])
  addFollows(STARTER_IDS.actionAskPiece, [
    STARTER_IDS.actionTalkInstruments,
    STARTER_IDS.actionAskInterests,
    STARTER_IDS.actionProposeCollab,
  ])
  addFollows(STARTER_IDS.actionProposeCollab, [
    STARTER_IDS.actionAskPiece,
    STARTER_IDS.actionTalkInstruments,
    STARTER_IDS.actionAskInterests,
  ])

  return actions.map((a) => byId.get(a.id) ?? a)
}