import type { DialogueLine } from '../../../schema/entities'
import { V3_ACT } from '../ids'
import {
  AGREE_LINES,
  APOLOGIZE_LINES,
  ART_SCENE,
  CAFE_SCENE,
  CHANGE_TOPIC_LINES,
  CHECK_IN_LINES,
  COMPLIMENT_LINES,
  DISAGREE_LINES,
  DISCLOSE_LINES,
  END_LINES,
  EXPRESS_LINES,
  FILLER_LINES,
  GAME_NIGHT_SCENE,
  GENERAL_ASKS,
  GENERAL_INFORMS,
  GENERAL_JOKES,
  GREET_LINES,
  OPEN_MIC_SCENE,
  PASTA_SCENE,
  RAINY_SCENE,
  RESPOND_GENERIC,
  RESPOND_TO_ASK,
  RESPOND_TO_DISAGREE,
  RESPOND_TO_CHECK_IN,
  RESPOND_TO_DISCLOSE,
  RESPOND_TO_EXPRESS,
  RESPOND_TO_JOKE,
  SUGGEST_LINES,
  TOPIC_PACKS,
} from './banks'

type SceneRow = {
  intent: string
  text: string
  topics: string[]
  respondsTo?: string
}

const INTENT_TO_ACT: Record<string, string> = {
  greet: V3_ACT.greet,
  joke: V3_ACT.joke,
  express: V3_ACT.express,
  compliment: V3_ACT.compliment,
  ask: V3_ACT.ask,
  inform: V3_ACT.inform,
  respond: V3_ACT.respond,
  agree: V3_ACT.agree,
  disagree: V3_ACT.disagree,
  disclose: V3_ACT.disclose,
  suggest: V3_ACT.suggest,
  check_in: V3_ACT.checkIn,
  apologize: V3_ACT.apologize,
  change_topic: V3_ACT.changeTopic,
  end: V3_ACT.end,
}

function lineBase(
  id: string,
  actId: string,
  intent: string,
  text: string,
  sortOrder: number,
  extra: Partial<DialogueLine> = {},
): DialogueLine {
  return {
    id,
    text,
    dialogueActId: actId,
    intent,
    topics: extra.topics ?? ['community'],
    tones: extra.tones ?? ['casual'],
    emotionalContext: extra.emotionalContext ?? [],
    socialContext: extra.socialContext ?? ['café', 'friends'],
    tags: extra.tags ?? [intent],
    enabled: true,
    sortOrder,
    respondsToIntent: extra.respondsToIntent,
    isFallback: extra.isFallback,
    ...extra,
  }
}

function pushPool(
  out: DialogueLine[],
  order: { n: number },
  actId: string,
  intent: string,
  texts: string[],
  meta?: Partial<DialogueLine>,
): void {
  texts.forEach((text) => {
    out.push(
      lineBase(
        `v3_line_${actId}_${intent}_${order.n}`,
        actId,
        intent,
        text,
        order.n++,
        meta,
      ),
    )
  })
}

function pushRespondPool(
  out: DialogueLine[],
  order: { n: number },
  texts: string[],
  respondsToIntent: string,
  topics = ['social'],
): void {
  texts.forEach((text) => {
    out.push(
      lineBase(
        `v3_line_${V3_ACT.respond}_r_${respondsToIntent}_${order.n}`,
        V3_ACT.respond,
        'respond',
        text,
        order.n++,
        { respondsToIntent, topics, tags: ['respond', respondsToIntent] },
      ),
    )
  })
}

function pushScene(
  out: DialogueLine[],
  order: { n: number },
  scene: SceneRow[],
  tag: string,
): void {
  for (const row of scene) {
    const actId = INTENT_TO_ACT[row.intent] ?? V3_ACT.respond
    out.push(
      lineBase(
        `v3_line_scene_${tag}_${order.n}`,
        actId,
        row.intent,
        row.text,
        order.n++,
        {
          topics: row.topics,
          tags: [tag, row.intent, ...row.topics],
          respondsToIntent: row.respondsTo,
        },
      ),
    )
  }
}

export function buildLibraryV3DialogueLines(): DialogueLine[] {
  const out: DialogueLine[] = []
  const order = { n: 0 }

  pushPool(out, order, V3_ACT.greet, 'greet', GREET_LINES, {
    topics: ['social', 'community'],
    tones: ['friendly'],
    tags: ['greet', 'initiative'],
  })
  pushPool(out, order, V3_ACT.ask, 'ask', GENERAL_ASKS, {
    topics: ['community', 'social'],
    tones: ['curious'],
    tags: ['ask'],
  })
  pushPool(out, order, V3_ACT.inform, 'inform', GENERAL_INFORMS, {
    topics: ['community'],
    tags: ['inform'],
  })
  pushPool(out, order, V3_ACT.joke, 'joke', GENERAL_JOKES, {
    topics: ['humor', 'daily_life'],
    tones: ['humorous'],
    emotionalContext: ['playful'],
  })

  for (const pack of TOPIC_PACKS) {
    const topics = [pack.topic]
    pushPool(out, order, V3_ACT.joke, 'joke', pack.jokes, {
      topics,
      tags: [pack.topic, 'humor'],
    })
    pushPool(out, order, V3_ACT.ask, 'ask', pack.asks, {
      topics,
      tones: ['curious'],
      tags: [pack.topic, 'ask'],
    })
    pushPool(out, order, V3_ACT.inform, 'inform', pack.informs, {
      topics,
      tags: [pack.topic, 'inform'],
    })
    pushPool(out, order, V3_ACT.suggest, 'suggest', pack.suggests, {
      topics,
      tags: [pack.topic, 'suggest'],
    })
  }

  pushPool(out, order, V3_ACT.express, 'express', EXPRESS_LINES, {
    topics: ['social'],
    tones: ['warm'],
  })
  pushPool(out, order, V3_ACT.compliment, 'compliment', COMPLIMENT_LINES, {
    topics: ['social'],
    tones: ['warm', 'sincere'],
  })
  pushPool(out, order, V3_ACT.agree, 'agree', AGREE_LINES, {
    topics: ['social'],
    respondsToIntent: undefined,
  })
  pushPool(out, order, V3_ACT.disagree, 'disagree', DISAGREE_LINES, {
    topics: ['social'],
    tones: ['thoughtful'],
  })
  pushPool(out, order, V3_ACT.disclose, 'disclose', DISCLOSE_LINES, {
    topics: ['personal'],
    tones: ['vulnerable'],
    emotionalContext: ['anxious', 'hopeful'],
  })
  pushPool(out, order, V3_ACT.suggest, 'suggest', SUGGEST_LINES, {
    topics: ['community'],
    tones: ['practical'],
  })
  pushPool(out, order, V3_ACT.checkIn, 'check_in', CHECK_IN_LINES, {
    topics: ['social'],
    tones: ['caring'],
  })
  pushPool(out, order, V3_ACT.apologize, 'apologize', APOLOGIZE_LINES, {
    topics: ['social'],
    tones: ['sincere'],
  })
  pushPool(out, order, V3_ACT.changeTopic, 'change_topic', CHANGE_TOPIC_LINES, {
    topics: ['social'],
  })
  pushPool(out, order, V3_ACT.end, 'end', END_LINES, {
    topics: ['social'],
    tones: ['polite'],
    tags: ['closing'],
  })

  pushPool(out, order, V3_ACT.inform, 'inform', FILLER_LINES, {
    topics: ['community', 'daily_life'],
    tags: ['ambient'],
  })
  pushPool(out, order, V3_ACT.respond, 'respond', RESPOND_GENERIC, {
    topics: ['social'],
    tags: ['respond'],
  })
  pushRespondPool(out, order, RESPOND_TO_JOKE, 'joke', ['cooking', 'humor'])
  pushRespondPool(out, order, RESPOND_TO_ASK, 'ask')
  pushRespondPool(out, order, RESPOND_TO_CHECK_IN, 'check_in', ['social', 'personal'])
  pushRespondPool(out, order, RESPOND_TO_DISCLOSE, 'disclose', ['personal'])
  pushRespondPool(out, order, RESPOND_TO_DISAGREE, 'disagree')
  pushRespondPool(out, order, RESPOND_TO_EXPRESS, 'express')

  const scenes: [string, SceneRow[]][] = [
    ['pasta', PASTA_SCENE],
    ['open_mic', OPEN_MIC_SCENE],
    ['cafe', CAFE_SCENE],
    ['games', GAME_NIGHT_SCENE],
    ['art', ART_SCENE],
    ['rain', RAINY_SCENE],
  ]
  for (const [tag, scene] of scenes) {
    pushScene(out, order, scene, tag)
  }

  out.push(
    lineBase('v3_line_fallback', V3_ACT.respond, 'respond', '…', 9999, {
      topics: ['social'],
      isFallback: true,
      tags: ['fallback'],
    }),
  )

  return out
}