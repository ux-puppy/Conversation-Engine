import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'
import type { Character, Project } from '../../schema/entities'
import type { CharacterStatHighlight } from './characterCardStats'
import {
  formatHighlightDelta,
  getCharacterMetaLine,
  getCharacterOutlierGroups,
} from './characterCardStats'

const MAX_CHIPS_PER_GROUP = 5

function OutlierChip({ item }: { item: CharacterStatHighlight }) {
  const positive = item.delta > 0
  return (
    <span
      className="inline-flex max-w-[10.5rem] items-center gap-1 rounded-md bg-editor-shell/80 px-1.5 py-0.5 text-[10px]"
      title={`${item.name} (${formatHighlightDelta(item.delta)} vs baseline)`}
    >
      <span className="min-w-0 truncate font-medium text-foreground/95">
        {item.name}
      </span>
      <span
        className={cn(
          'shrink-0 tabular-nums font-medium',
          positive ? 'text-ce-positive' : 'text-ce-negative',
        )}
      >
        {formatHighlightDelta(item.delta)}
      </span>
    </span>
  )
}

function OutlierGroupRow({
  title,
  items,
}: {
  title: string
  items: CharacterStatHighlight[]
}) {
  const visible = items.slice(0, MAX_CHIPS_PER_GROUP)
  const overflow = items.length - visible.length

  return (
    <div className="grid grid-cols-[4.25rem_1fr] items-start gap-x-2 gap-y-1">
      <span className="pt-0.5 text-[10px] font-medium text-muted-foreground">
        {title}
      </span>
      <div className="flex min-w-0 flex-wrap gap-1">
        {visible.map((item) => (
          <OutlierChip key={item.name} item={item} />
        ))}
        {overflow > 0 ? (
          <span className="self-center px-0.5 text-[10px] text-muted-foreground">
            +{overflow}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export function CharacterGalleryCard({
  character,
  project,
}: {
  character: Character
  project: Project
}) {
  const meta = getCharacterMetaLine(character, project)
  const groups = getCharacterOutlierGroups(character, project)

  return (
    <Link
      to={`/characters/${character.id}`}
      className="group flex flex-col rounded-lg border border-border bg-panel p-3 transition-colors hover:border-foreground/25 hover:bg-panel-elevated/35"
    >
      <div className="flex gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-editor-shell text-lg font-semibold text-foreground/90"
          aria-hidden
        >
          {character.avatarRef?.trim() || character.name.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-semibold leading-tight tracking-tight group-hover:text-foreground">
              {character.name}
            </h3>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                character.status === 'archived'
                  ? 'bg-muted text-muted-foreground'
                  : 'bg-ce-positive/12 text-ce-positive',
              )}
            >
              {character.status === 'archived' ? 'Archived' : 'Active'}
            </span>
          </div>
          {meta.length > 0 ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              {meta.join(' · ')}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 border-t border-border/60 pt-2.5">
        {groups.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            Stats at baseline across traits, interests, preferences, skills, and
            state.
          </p>
        ) : (
          <div className="space-y-2">
            {groups.map((g) => (
              <OutlierGroupRow key={g.kind} title={g.title} items={g.items} />
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}