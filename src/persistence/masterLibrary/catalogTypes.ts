export type CatalogGroup = {
  id: string
  label: string
  items: string[]
}

export type MasterCatalog = {
  version: number
  sections: {
    topics: { groups: CatalogGroup[] }
    actions: { groups: CatalogGroup[] }
    intentions: { items: string[] }
    beats: { items: string[] } | string[]
    emotions: { groups: CatalogGroup[] }
    narrativeFlags: { groups: CatalogGroup[] }
    memories: { groups: CatalogGroup[] }
    relationshipFlags: { groups: CatalogGroup[] }
    context: { groups: CatalogGroup[] }
    speakingStyles: { items: string[] }
    dialogueVariations: { items: string[] }
    deliveryModifiers: { items: string[] }
    traits: { items: string[] }
    preferences: { items: string[] }
    skills: { items: string[] }
  }
}