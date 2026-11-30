import type { MasterCatalog } from './catalogTypes'
import catalogJson from '../../../content/master-library/catalog.json'

export function loadMasterCatalog(): MasterCatalog {
  return catalogJson as MasterCatalog
}