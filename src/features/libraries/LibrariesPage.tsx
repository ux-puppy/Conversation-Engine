import * as Tabs from '@radix-ui/react-tabs'
import { useState } from 'react'
import { newId } from '../../schema/ids'
import { useProjectStore } from '../../store/projectStore'
import { DefinitionLibraryPanel } from './DefinitionLibraryPanel'

const tabs = [
  { key: 'traits' as const, label: 'Traits' },
  { key: 'interests' as const, label: 'Interests' },
  { key: 'preferences' as const, label: 'Social Preferences' },
  { key: 'skills' as const, label: 'Skills' },
  { key: 'categories' as const, label: 'Categories / Tags' },
]

export function LibrariesPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]['key']>('traits')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <h2 className="mb-4 shrink-0 text-lg font-semibold">Definition Libraries</h2>
      <Tabs.Root
        className="flex min-h-0 flex-1 flex-col"
        value={tab}
        onValueChange={(v) => setTab(v as typeof tab)}
      >
        <Tabs.List className="mb-4 flex shrink-0 gap-1 rounded-lg bg-segment p-1">
          {tabs.map((t) => (
            <Tabs.Trigger
              key={t.key}
              value={t.key}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors data-[state=active]:bg-segment-active data-[state=active]:text-segment-active-fg"
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {tabs.map((t) => (
          <Tabs.Content
            key={t.key}
            value={t.key}
            className="flex min-h-0 flex-1 flex-col outline-none data-[state=inactive]:hidden"
          >
            <DefinitionLibraryPanel collectionKey={t.key} />
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </div>
  )
}

export function createLibraryItem(
  key: (typeof tabs)[number]['key'],
) {
  const project = useProjectStore.getState().project
  const sort =
    (project?.[key === 'categories' ? 'categories' : key]?.length ?? 0) + 1
  switch (key) {
    case 'traits':
      return {
        id: newId('trait'),
        name: 'New trait',
        description: '',
        defaultStrength: 3,
        modifiers: [],
        enabled: true,
        sortOrder: sort,
      }
    case 'interests':
      return {
        id: newId('interest'),
        name: 'New interest',
        description: '',
        tags: [],
        enabled: true,
        sortOrder: sort,
      }
    case 'preferences':
      return {
        id: newId('pref'),
        name: 'New preference',
        description: '',
        scaleMin: -3,
        scaleMax: 3,
        enabled: true,
        sortOrder: sort,
      }
    case 'skills':
      return {
        id: newId('skill'),
        name: 'New skill',
        description: '',
        scaleMin: 0,
        scaleMax: 5,
        enabled: true,
        sortOrder: sort,
      }
    case 'categories':
      return {
        id: newId('cat'),
        name: 'New category',
        description: '',
        sortOrder: sort,
      }
  }
}