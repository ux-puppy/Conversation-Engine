import type { Project } from '../../schema/entities'
import { SCHEMA_VERSION } from '../../schema/entities'
import { buildDefaultFeelingStats } from '../buildDefaultFeelingStats'
import { buildDefaultRelationshipProperties } from '../buildDefaultRelationshipProperties'
import { buildIdentityLibraries } from '../defaults/buildIdentityLibraries'
import { buildDefaultSkillCategories } from '../defaults/buildSkillCategories'
import { defaultLlmRepliesEnabled } from '../llmEnabledPreference'
import {
  buildV3Categories,
  buildV3DialogueActs,
  buildV3Interests,
  buildV3Preferences,
  buildV3Skills,
  buildV3Traits,
} from './definitions'
import { buildV3Characters, buildV3Relationships } from './characters'
import { buildLibraryV3DialogueLines } from './dialogue/generateDialogueLines'
import { V3_IDS } from './ids'

export function buildLibraryV3Project(): Project {
  const t = new Date().toISOString()
  const identity = buildIdentityLibraries()
  const settings: Project['settings'] = {
    moodThresholds: {},
    tierThresholds: { negativeMax: 34, neutralMax: 64, positiveMax: 84 },
    componentCaps: {
      actionBase: 15,
      preferenceMatch: 15,
      relevantSkill: 10,
      relationshipContext: 10,
      emotionalState: 10,
      traitRuleModifiers: 10,
      ruleModifiers: 10,
      memory: 6,
      randomVariance: 3,
      deliveryBonus: 12,
      riskPenalty: 15,
    },
    deterministicMode: false,
    scoringPerspective: 'target',
    relationshipDefaults: {
      affinity: 0,
      trust: 22,
      familiarity: 12,
      romance: 0,
      tension: 0,
      resentment: 0,
    },
    memoryDecayPerDay: 0.05,
    dialogueSourcePreference: 'authored',
    llm: {
      enabled: defaultLlmRepliesEnabled(),
      model: 'gemini-3.8-flash',
      temperature: 0.85,
      maxOutputTokens: 140,
      historyTurns: 8,
      styleNotes:
        'Arts-center regulars; grounded humor; no plot dumps; stay in scene.',
    },
  }

  return {
    id: V3_IDS.project,
    name: 'Library for V3',
    origin: 'library_v3',
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    settings,
    categories: buildV3Categories(),
    traits: buildV3Traits(),
    interests: buildV3Interests(),
    preferences: buildV3Preferences(),
    skills: buildV3Skills(),
    skillCategories: buildDefaultSkillCategories(),
    feelingStats: buildDefaultFeelingStats(),
    relationshipProperties: buildDefaultRelationshipProperties(),
    ...identity,
    dialogueActs: buildV3DialogueActs(),
    dialogueLines: buildLibraryV3DialogueLines(),
    characters: buildV3Characters(),
    relationships: buildV3Relationships(),
    memories: [],
    sessions: [],
    turns: [],
  }
}