import type { Project } from '../../schema/entities'
import { SCHEMA_VERSION } from '../../schema/entities'
import {
  buildActionCategories,
  buildInterests,
  buildPreferences,
  buildSkills,
  buildTopicCategories,
  buildTraits,
} from './buildLibraries'
import { buildActions } from './buildActions'
import { buildNarrativeFlags } from './buildFlags'
import { buildMasterDialogue } from './buildDialogue'
import { buildRules } from './buildRules'
import { buildCharacters, buildRelationships } from './buildCharacters'

const now = () => new Date().toISOString()

export function createMasterLibraryProject(): Project {
  const topicCategories = buildTopicCategories()
  const actionCategories = buildActionCategories()
  const categories = [...topicCategories, ...actionCategories]
  const interests = buildInterests(topicCategories)
  const traits = buildTraits()
  const preferences = buildPreferences()
  const skills = buildSkills()
  const narrativeFlags = buildNarrativeFlags()
  const actions = buildActions()
  const rules = buildRules()
  const dialogueTemplates = buildMasterDialogue(actions)
  const characters = buildCharacters()
  const relationships = buildRelationships(characters)
  const t = now()

  return {
    id: 'project_master_library',
    name: 'Social Simulation Master Library',
    origin: 'master',
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    settings: {
      tierThresholds: {
        negativeMax: 34,
        neutralMax: 64,
        positiveMax: 84,
      },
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
      },
      deterministicMode: false,
      scoringPerspective: 'target',
      relationshipDefaults: { affinity: 0, trust: 25, familiarity: 15 },
      memoryDecayPerDay: 0.05,
      llm: {
        enabled: true,
        model: 'gemini-3.8-flash',
        temperature: 0.9,
        maxOutputTokens: 120,
        historyTurns: 8,
        styleNotes: '',
      },
    },
    categories,
    traits,
    interests,
    preferences,
    skills,
    narrativeFlags,
    actions,
    rules,
    dialogueTemplates,
    characters,
    relationships,
    memories: [],
    sessions: [],
    turns: [],
  }
}