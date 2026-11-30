import type { Project } from '../../schema/entities'
import { applyGreetMoodVariants } from '../greetMoodVariants'
import { createStarterProject } from '../starterProject'

export function createMasterLiteProject(): Project {
  const base = createStarterProject()
  const t = new Date().toISOString()
  return applyGreetMoodVariants({
    ...base,
    id: 'project_master_lite',
    name: 'Master Library (Lite · tune)',
    origin: 'master_lite',
    createdAt: t,
    updatedAt: t,
  })
}