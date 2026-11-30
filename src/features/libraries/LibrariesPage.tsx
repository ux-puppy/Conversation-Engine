import * as Tabs from '@radix-ui/react-tabs'
import { useState } from 'react'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { newId } from '../../schema/ids'
import { useProjectStore } from '../../store/projectStore'
import { DefinitionLibraryPanel, type LibCollectionKey } from './DefinitionLibraryPanel'

const tabs = [
  { key: 'traits' as const, label: 'Traits' },
  { key: 'interests' as const, label: 'Interests' },
  { key: 'preferences' as const, label: 'Social Preferences' },
  { key: 'skills' as const, label: 'Skills' },
  { key: 'feelingStats' as const, label: 'Feelings' },
  { key: 'relationshipProperties' as const, label: 'Relationship' },
  { key: 'identity' as const, label: 'Identity' },
] as const

type PageTabKey = (typeof tabs)[number]['key']

const identitySegments = [
  { value: 'ageBrackets', label: 'Age' },
  { value: 'genders', label: 'Gender' },
  { value: 'sexualAttractions', label: 'Attraction' },
] as const satisfies { value: LibCollectionKey; label: string }[]

export function LibrariesPage() {
  const [tab, setTab] = useState<PageTabKey>('traits')
  const [identityKey, setIdentityKey] =
    useState<(typeof identitySegments)[number]['value']>('genders')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <h2 className="mb-4 shrink-0 text-lg font-semibold">Definition Libraries</h2>
      <p className="mb-3 shrink-0 text-xs text-foreground/50">
        Only stats and defs that feed eligibility, scoring, reactions, effects,
        or dialogue. Organizing-only lists (skill categories, action categories)
        are preset data, not shown here.
      </p>
      <Tabs.Root
        className="flex min-h-0 flex-1 flex-col"
        value={tab}
        onValueChange={(v) => setTab(v as PageTabKey)}
      >
        <Tabs.List className="mb-4 flex shrink-0 flex-wrap gap-1 rounded-lg bg-segment p-1">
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
            {t.key === 'identity' ? (
              <>
                <SegmentedControl
                  className="mb-3 shrink-0"
                  options={identitySegments.map((s) => ({
                    value: s.value,
                    label: s.label,
                  }))}
                  value={identityKey}
                  onChange={(v) =>
                    setIdentityKey(v as (typeof identitySegments)[number]['value'])
                  }
                  compact
                />
                <DefinitionLibraryPanel collectionKey={identityKey} />
              </>
            ) : (
              <DefinitionLibraryPanel collectionKey={t.key} />
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </div>
  )
}

export function createLibraryItem(key: LibCollectionKey) {
  const project = useProjectStore.getState().project
  const sort = (project?.[key]?.length ?? 0) + 1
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
    case 'feelingStats': {
      const slug = newId('feel')
      return {
        id: slug,
        name: 'New feeling stat',
        description: '',
        kind: 'bipolar' as const,
        negativeLabel: 'Low',
        positiveLabel: 'High',
        enabled: true,
        sortOrder: sort,
        builtin: false,
      }
    }
    case 'relationshipProperties': {
      const slug = newId('rprop')
      return {
        id: slug,
        name: 'New relationship property',
        description: '',
        kind: 'vital' as const,
        defaultValue: 50,
        enabled: true,
        sortOrder: sort,
        builtin: false,
      }
    }
    case 'ageBrackets':
      return {
        id: newId('age'),
        name: 'New age bracket',
        description: '',
        conversationTag: 'age_custom',
        compatibleGenderIds: [],
        enabled: true,
        sortOrder: sort,
      }
    case 'genders':
      return {
        id: newId('gender'),
        name: 'New gender',
        description: '',
        conversationTag: 'gender_custom',
        compatibleGenderIds: [],
        enabled: true,
        sortOrder: sort,
      }
    case 'sexualAttractions':
      return {
        id: newId('attr'),
        name: 'New preference',
        description: '',
        conversationTag: 'attraction_custom',
        compatibleGenderIds: [],
        enabled: true,
        sortOrder: sort,
      }
  }
}