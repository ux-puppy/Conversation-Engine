import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import {
  CharacterEditorPage,
  CharactersPage,
} from './features/characters/CharactersPage'
import { DialoguePage } from './features/dialogue/DialoguePage'
import { InteractionsPage } from './features/interactions/InteractionsPage'
import { LibrariesPage } from './features/libraries/LibrariesPage'
import { MemoryPage } from './features/memory/MemoryPage'
import { RelationshipsPage } from './features/relationships/RelationshipsPage'
import { RulesPage } from './features/rules/RulesPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { BranchingPage } from './features/branching/BranchingPage'
import { NarrativeFlagsPage } from './features/narrative/NarrativeFlagsPage'
import { BalancePage } from './features/balance/BalancePage'
import { SimulationPage } from './features/simulation/SimulationPage'
import { loadActiveProject, saveProject } from './persistence/db'
import { repairLegacyProject } from './persistence/repairProject'
import { useProjectStore } from './store/projectStore'

function Bootstrap() {
  const setProject = useProjectStore((s) => s.setProject)
  const initFromStarter = useProjectStore((s) => s.initFromStarter)
  const loaded = useProjectStore((s) => s.loaded)

  useEffect(() => {
    void (async () => {
      const existing = await loadActiveProject()
      if (existing) {
        const repaired = repairLegacyProject(existing)
        setProject(repaired)
        if (repaired !== existing) await saveProject(repaired)
        useProjectStore.setState({ loaded: true, saveStatus: 'saved' })
      } else {
        initFromStarter()
        const p = useProjectStore.getState().project
        if (p) await saveProject(p)
        useProjectStore.setState({ saveStatus: 'saved' })
      }
    })()
  }, [setProject, initFromStarter])

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading project…
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Navigate to="/characters" replace />} />
          <Route path="/characters" element={<CharactersPage />} />
          <Route path="/characters/:id" element={<CharacterEditorPage />} />
          <Route path="/libraries" element={<LibrariesPage />} />
          <Route path="/interactions" element={<InteractionsPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/dialogue" element={<DialoguePage />} />
          <Route path="/narrative-flags" element={<NarrativeFlagsPage />} />
          <Route path="/branching" element={<BranchingPage />} />
          <Route path="/relationships" element={<RelationshipsPage />} />
          <Route path="/memory" element={<MemoryPage />} />
          <Route path="/simulation" element={<SimulationPage />} />
          <Route path="/balance" element={<BalancePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return <Bootstrap />
}