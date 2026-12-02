import type { DialogueActDefinition, Project } from '../../schema/entities'

export function listEnabledActs(project: Project): DialogueActDefinition[] {
  return project.dialogueActs.filter((a) => a.enabled)
}

export function getDialogueAct(
  project: Project,
  dialogueActId: string,
): DialogueActDefinition | undefined {
  return project.dialogueActs.find((a) => a.id === dialogueActId)
}

/** @deprecated */
export const getInteraction = getDialogueAct
export const listEnabledInteractions = listEnabledActs