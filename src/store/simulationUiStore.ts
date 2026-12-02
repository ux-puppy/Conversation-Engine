import { create } from 'zustand'

const DOCK_COLLAPSED_KEY = 'ce.simulation.dockCollapsed'

function readBool(key: string, fallback: boolean) {
  if (typeof window === 'undefined') return fallback
  try {
    const v = localStorage.getItem(key)
    if (v === 'true') return true
    if (v === 'false') return false
  } catch {
    /* ignore */
  }
  return fallback
}

type SimulationUiState = {
  openSessionId: string | null
  dockComposingNew: boolean
  dockCollapsed: boolean
  expandedTurn: string | null
  debugForceActId: string | null
  autoPlay: boolean
  whyActionId: string | null
  topicPick: { dialogueActId: string } | null
  generatingTurnId: string | null

  setOpenSessionId: (id: string | null) => void
  setDockComposingNew: (composing: boolean) => void
  setDockCollapsed: (collapsed: boolean) => void
  toggleDockCollapsed: () => void
  setExpandedTurn: (id: string | null) => void
  setDebugForceActId: (id: string | null) => void
  setAutoPlay: (on: boolean) => void
  setWhyActionId: (id: string | null) => void
  setTopicPick: (pick: { dialogueActId: string } | null) => void
  setGeneratingTurnId: (
    id: string | null | ((cur: string | null) => string | null),
  ) => void
}

export const useSimulationUiStore = create<SimulationUiState>((set) => ({
  openSessionId: null,
  dockComposingNew: false,
  dockCollapsed: readBool(DOCK_COLLAPSED_KEY, true),
  expandedTurn: null,
  debugForceActId: null,
  autoPlay: false,
  whyActionId: null,
  topicPick: null,
  generatingTurnId: null,

  setOpenSessionId: (id) =>
    set((s) => ({
      openSessionId: id,
      dockComposingNew: id ? false : s.dockComposingNew,
    })),
  setDockComposingNew: (composing) =>
    set((s) => ({
      dockComposingNew: composing,
      openSessionId: composing ? null : s.openSessionId,
    })),
  setDockCollapsed: (collapsed) => {
    set({ dockCollapsed: collapsed })
    try {
      localStorage.setItem(DOCK_COLLAPSED_KEY, String(collapsed))
    } catch {
      /* ignore */
    }
  },
  toggleDockCollapsed: () =>
    set((s) => {
      const collapsed = !s.dockCollapsed
      try {
        localStorage.setItem(DOCK_COLLAPSED_KEY, String(collapsed))
      } catch {
        /* ignore */
      }
      return { dockCollapsed: collapsed }
    }),
  setExpandedTurn: (id) => set({ expandedTurn: id }),
  setDebugForceActId: (id) => set({ debugForceActId: id }),
  setAutoPlay: (on) => set({ autoPlay: on }),
  setWhyActionId: (id) => set({ whyActionId: id }),
  setTopicPick: (pick) => set({ topicPick: pick }),
  setGeneratingTurnId: (id) =>
    set((s) => ({
      generatingTurnId: typeof id === 'function' ? id(s.generatingTurnId) : id,
    })),
}))