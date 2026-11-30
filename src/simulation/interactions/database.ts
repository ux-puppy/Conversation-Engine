import type { ActionDefinition, Project } from '../../schema/entities'

export function listEnabledInteractions(project: Project): ActionDefinition[] {
  return project.actions.filter((a) => a.enabled)
}

export function getInteraction(
  project: Project,
  actionId: string,
): ActionDefinition | undefined {
  return project.actions.find((a) => a.id === actionId)
}