import type { Project } from '../../schema/entities'
import { createMasterLibraryProject } from '../masterLibrary/createMasterLibraryProject'
import { pruneMasterToLite } from './pruneMasterToLite'

export function createMasterLiteProject(): Project {
  const full = createMasterLibraryProject()
  const pruned = pruneMasterToLite(full)
  const t = new Date().toISOString()
  return {
    ...pruned,
    id: 'project_master_lite',
    name: 'Master Library (Lite · tune)',
    origin: 'master_lite',
    createdAt: t,
    updatedAt: t,
  }
}