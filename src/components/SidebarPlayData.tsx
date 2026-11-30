import type { Project } from '../schema/entities'
import { useProjectStore } from '../store/projectStore'
import { useSimulationUiStore } from '../store/simulationUiStore'
import {
  clearAllPlayData,
  clearConversationHistory,
  clearMemories,
  resetCharacterEmotionalState,
  resetRelationships,
} from '../persistence/clearPlayData'
import { Button } from './ui/Button'

export function SidebarPlayData() {
  const project = useProjectStore((s) => s.project)
  const patchProject = useProjectStore((s) => s.patchProject)

  if (!project) return null

  const sessionCount = project.sessions.length
  const memoryCount = project.memories.length
  const turnCount = project.turns.length

  function resetSimulationUi() {
    useSimulationUiStore.getState().setDockComposingNew(false)
    useSimulationUiStore.getState().setOpenSessionId(null)
    useSimulationUiStore.getState().setExpandedTurn(null)
    useSimulationUiStore.getState().setTopicPick(null)
    useSimulationUiStore.getState().setWhyActionId(null)
  }

  function run(
    label: string,
    apply: (p: Project) => void,
    options?: { resetUi?: boolean },
  ) {
    if (!window.confirm(`${label}?\n\nThis cannot be undone.`)) return
    patchProject((p) => {
      apply(p)
      p.updatedAt = new Date().toISOString()
    })
    if (options?.resetUi) resetSimulationUi()
  }

  return (
    <section className="shrink-0 border-t border-border px-2 py-2">
      <h2 className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Clear play data
      </h2>
      <ul className="space-y-0.5">
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-start px-2 text-xs font-normal"
            disabled={sessionCount === 0 && turnCount === 0}
            onClick={() =>
              run(
                `Clear conversation history (${sessionCount} chat${sessionCount === 1 ? '' : 's'}, ${turnCount} turn${turnCount === 1 ? '' : 's'})`,
                clearConversationHistory,
                { resetUi: true },
              )
            }
          >
            Conversations
            {sessionCount > 0 ? (
              <span className="ml-auto text-[10px] text-muted-foreground">
                {sessionCount}
              </span>
            ) : null}
          </Button>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-start px-2 text-xs font-normal"
            disabled={memoryCount === 0}
            onClick={() =>
              run(
                `Clear memories (${memoryCount})`,
                clearMemories,
              )
            }
          >
            Memories
            {memoryCount > 0 ? (
              <span className="ml-auto text-[10px] text-muted-foreground">
                {memoryCount}
              </span>
            ) : null}
          </Button>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-start px-2 text-xs font-normal"
            disabled={project.relationships.length === 0}
            onClick={() =>
              run(
                'Reset relationships (affinity, trust, familiarity, flags)',
                resetRelationships,
              )
            }
          >
            Relationships
          </Button>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-start px-2 text-xs font-normal"
            onClick={() =>
              run(
                'Reset character mood, energy, and social battery',
                resetCharacterEmotionalState,
              )
            }
          >
            Character moods
          </Button>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-full justify-start px-2 text-xs text-ce-negative hover:bg-ce-negative/10 hover:text-ce-negative"
            disabled={
              sessionCount === 0 &&
              turnCount === 0 &&
              memoryCount === 0 &&
              project.relationships.length === 0
            }
            onClick={() =>
              run(
                'Clear all play data (chats, memories, moods, relationships)',
                clearAllPlayData,
                { resetUi: true },
              )
            }
          >
            All play data
          </Button>
        </li>
      </ul>
    </section>
  )
}