import Dexie, { type EntityTable } from 'dexie'
import type { Project } from '../schema/entities'

class ConversationStudioDB extends Dexie {
  projects!: EntityTable<Project, 'id'>

  constructor() {
    super('ConversationStudioDB')
    this.version(1).stores({
      projects: 'id, name, updatedAt',
    })
  }
}

export const db = new ConversationStudioDB()

const ACTIVE_KEY = 'activeProjectId'

export async function loadActiveProject(): Promise<Project | null> {
  const activeId = localStorage.getItem(ACTIVE_KEY)
  if (activeId) {
    const p = await db.projects.get(activeId)
    if (p) return p
  }
  const first = await db.projects.orderBy('updatedAt').reverse().first()
  return first ?? null
}

export async function saveProject(project: Project): Promise<void> {
  const next = { ...project, updatedAt: new Date().toISOString() }
  await db.projects.put(next)
  localStorage.setItem(ACTIVE_KEY, next.id)
}

export function setActiveProjectId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id)
}