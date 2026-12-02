import type { Project } from '../schema/entities'

export function sessionTurnsSorted(project: Project, sessionId: string) {
  return project.turns
    .filter((t) => t.sessionId === sessionId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}