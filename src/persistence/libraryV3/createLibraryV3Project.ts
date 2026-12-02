import type { Project } from '../../schema/entities'
import { buildLibraryV3Project } from './buildLibraryV3'

export function createLibraryV3Project(): Project {
  return buildLibraryV3Project()
}