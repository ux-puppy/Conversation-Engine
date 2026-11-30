import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { temporal } from 'zundo'
import type { Project } from '../schema/entities'
import { newId } from '../schema/ids'
import { saveProject } from '../persistence/db'
import { findDependents } from '../validation/references'
import { createMasterLibraryProject } from '../persistence/masterLibrary/createMasterLibraryProject'
import { createMasterLiteProject } from '../persistence/masterLite/createMasterLiteProject'
import { createStarterProject } from '../persistence/starterProject'

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error'

type CollectionKey =
  | 'traits'
  | 'interests'
  | 'preferences'
  | 'skills'
  | 'feelingStats'
  | 'relationshipProperties'
  | 'ageBrackets'
  | 'genders'
  | 'sexualAttractions'
  | 'actions'
  | 'dialogueTemplates'
  | 'characters'

interface ProjectState {
  project: Project | null
  loaded: boolean
  saveStatus: SaveStatus
  validationBannerDismissed: boolean
  activeSimulationSessionId: string | null
  setProject: (p: Project) => void
  patchProject: (fn: (p: Project) => void) => void
  initFromStarter: () => void
  resetToStarter: () => void
  resetToMasterLibrary: () => void
  resetToMasterLite: () => void
  markUnsaved: () => void
  persist: () => Promise<void>
  addItem: <K extends CollectionKey>(
    key: K,
    item: Project[K][number],
  ) => void
  updateItem: <K extends CollectionKey>(
    key: K,
    id: string,
    patch: Partial<Project[K][number]>,
  ) => void
  duplicateItem: <K extends CollectionKey>(
    key: K,
    id: string,
    mapItem: (item: Project[K][number]) => Project[K][number],
  ) => void
  removeItem: <K extends CollectionKey>(
    key: K,
    id: string,
    strategy?: 'cancel' | 'remove-assignments',
    replaceId?: string,
  ) => { blocked: boolean; dependents: ReturnType<typeof findDependents> }
  reorderItems: <K extends CollectionKey>(key: K, ids: string[]) => void
  getDependents: (id: string) => ReturnType<typeof findDependents>
  removeCharacter: (id: string) => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

function schedulePersist(get: () => ProjectState) {
  if (saveTimer) clearTimeout(saveTimer)
  get().markUnsaved()
  saveTimer = setTimeout(() => {
    void get().persist()
  }, 500)
}

export const useProjectStore = create<ProjectState>()(
  temporal(
    immer((set, get) => ({
      project: null,
      loaded: false,
      saveStatus: 'saved',
      validationBannerDismissed: false,
      activeSimulationSessionId: null,

      setProject: (p) =>
        set((s) => {
          s.project = p
          s.loaded = true
          s.saveStatus = 'unsaved'
        }),

      patchProject: (fn) => {
        set((s) => {
          if (!s.project) return
          fn(s.project)
          s.saveStatus = 'unsaved'
        })
        schedulePersist(get)
      },

      initFromStarter: () => {
        const p = createStarterProject()
        p.id = newId('project')
        p.origin = 'starter'
        set({ project: p, loaded: true, saveStatus: 'unsaved' })
        schedulePersist(get)
      },

      resetToStarter: () => {
        const p = createStarterProject()
        p.id = get().project?.id ?? newId('project')
        p.name = get().project?.name ?? p.name
        p.origin = 'starter'
        set({ project: p, saveStatus: 'unsaved' })
        schedulePersist(get)
      },

      resetToMasterLibrary: () => {
        const p = createMasterLibraryProject()
        p.id = get().project?.id ?? newId('project')
        p.origin = 'master'
        set({ project: p, saveStatus: 'unsaved' })
        schedulePersist(get)
      },

      resetToMasterLite: () => {
        const p = createMasterLiteProject()
        p.id = get().project?.id ?? newId('project')
        p.origin = 'master_lite'
        set({ project: p, saveStatus: 'unsaved' })
        schedulePersist(get)
      },

      markUnsaved: () => set({ saveStatus: 'unsaved' }),

      persist: async () => {
        const { project } = get()
        if (!project) return
        set({ saveStatus: 'saving' })
        try {
          await saveProject(project)
          set({ saveStatus: 'saved' })
        } catch {
          set({ saveStatus: 'error' })
        }
      },

      addItem: (key, item) => {
        get().patchProject((p) => {
          // @ts-expect-error generic collection push
          p[key].push(item)
        })
      },

      updateItem: (key, id, patch) => {
        get().patchProject((p) => {
          const list = p[key] as { id: string }[]
          const idx = list.findIndex((x) => x.id === id)
          if (idx >= 0) Object.assign(list[idx], patch)
        })
      },

      duplicateItem: (key, id, mapItem) => {
        get().patchProject((p) => {
          const list = p[key] as { id: string }[]
          const src = list.find((x) => x.id === id)
          if (!src) return
          // @ts-expect-error push clone
          p[key].push(mapItem(structuredClone(src) as never))
        })
      },

      removeItem: (key, id, strategy = 'cancel', replaceId) => {
        const project = get().project
        if (!project) return { blocked: true, dependents: [] }
        const deps = findDependents(project, id)
        if (deps.length && strategy === 'cancel' && !replaceId) {
          return { blocked: true, dependents: deps }
        }
        get().patchProject((p) => {
          if (replaceId) {
            for (const c of p.characters) {
              c.traitAssignments = c.traitAssignments.map((t) =>
                t.traitId === id ? { ...t, traitId: replaceId } : t,
              )
              c.interestValues = c.interestValues.map((t) =>
                t.interestId === id ? { ...t, interestId: replaceId } : t,
              )
              c.socialPreferenceValues = c.socialPreferenceValues.map((t) =>
                t.preferenceId === id
                  ? { ...t, preferenceId: replaceId }
                  : t,
              )
              c.skillLevels = c.skillLevels.map((t) =>
                t.skillId === id ? { ...t, skillId: replaceId } : t,
              )
              if (c.ageBracketId === id) c.ageBracketId = replaceId
              if (c.genderId === id) c.genderId = replaceId
              c.sexualPreferenceIds = (c.sexualPreferenceIds ?? []).map(
                (pid) => (pid === id ? replaceId : pid),
              )
            }
            for (const a of p.actions) {
              if (a.requiredSkillId === id) a.requiredSkillId = replaceId
              if (a.targetPreferenceId === id)
                a.targetPreferenceId = replaceId
              if (a.categoryId === id) a.categoryId = replaceId
            }
            for (const d of p.dialogueTemplates) {
              if (d.actionId === id) d.actionId = replaceId
            }
          } else if (strategy === 'remove-assignments') {
            for (const c of p.characters) {
              c.traitAssignments = c.traitAssignments.filter(
                (t) => t.traitId !== id,
              )
              c.interestValues = c.interestValues.filter(
                (t) => t.interestId !== id,
              )
              c.socialPreferenceValues = c.socialPreferenceValues.filter(
                (t) => t.preferenceId !== id,
              )
              c.skillLevels = c.skillLevels.filter((t) => t.skillId !== id)
              if (c.ageBracketId === id) c.ageBracketId = undefined
              if (c.genderId === id) c.genderId = undefined
              c.sexualPreferenceIds = (c.sexualPreferenceIds ?? []).filter(
                (pid) => pid !== id,
              )
            }
            for (const a of p.sexualAttractions) {
              if ((a.compatibleGenderIds ?? []).includes(id)) {
                a.compatibleGenderIds = (a.compatibleGenderIds ?? []).filter(
                  (gid) => gid !== id,
                )
              }
            }
          }
          if (key === 'feelingStats') {
            for (const c of p.characters) {
              const emo = c.emotionalState as Record<string, number>
              delete emo[id]
            }
          }
          if (key === 'relationshipProperties') {
            delete p.settings.relationshipDefaults[id]
            for (const r of p.relationships) {
              const row = r as Record<string, unknown>
              delete row[id]
            }
          }
          // @ts-expect-error filter
          p[key] = p[key].filter((x: { id: string }) => x.id !== id)
        })
        return { blocked: false, dependents: deps }
      },

      reorderItems: (key, ids) => {
        get().patchProject((p) => {
          const list = p[key] as { id: string; sortOrder?: number }[]
          ids.forEach((id, i) => {
            const item = list.find((x) => x.id === id)
            if (item && 'sortOrder' in item) item.sortOrder = i
          })
          list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        })
      },

      getDependents: (id) => {
        const p = get().project
        return p ? findDependents(p, id) : []
      },

      removeCharacter: (id) => {
        get().patchProject((p) => {
          p.characters = p.characters.filter((c) => c.id !== id)
          p.relationships = p.relationships.filter(
            (r) =>
              r.sourceCharacterId !== id && r.targetCharacterId !== id,
          )
          p.memories = p.memories.filter((m) => m.ownerCharacterId !== id)
          const removedSessionIds = new Set(
            p.sessions
              .filter(
                (s) =>
                  s.initiatorId === id ||
                  s.participantIds[0] === id ||
                  s.participantIds[1] === id,
              )
              .map((s) => s.id),
          )
          p.sessions = p.sessions.filter((s) => !removedSessionIds.has(s.id))
          p.turns = p.turns.filter(
            (t) =>
              !removedSessionIds.has(t.sessionId) &&
              t.actorId !== id &&
              t.targetId !== id,
          )
        })
      },
    })),
    { limit: 50 },
  ),
)
