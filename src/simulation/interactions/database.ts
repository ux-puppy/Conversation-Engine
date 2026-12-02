import type { ActionDefinition, Project } from '../../schema/entities'

export function listEnabledInteractions(project: Project): ActionDefinition[] {
  return project.dialogueActs.filter((a) => a.enabled)
}

export function getInteraction(
  project: Project,
  actionId: string,
): ActionDefinition | undefined {
  return project.dialogueActs.find((a) => a.id === actionId)
}