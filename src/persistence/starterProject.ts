import type { Project } from '../schema/entities'
import { buildStarterV18Project } from './buildStarterV18'

export { STARTER_IDS } from './starterIds'
export { ACT_IDS } from './buildStarterV18'

export function createStarterProject(): Project {
  return buildStarterV18Project()
}