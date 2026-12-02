import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { fieldCaption, labeledField } from '../../lib/fieldStyles'
import { cn } from '../../lib/utils'
import type { Character } from '../../schema/entities'
import { useProjectStore } from '../../store/projectStore'
import { useSimulationConversation } from './useSimulationConversation'

export type ConversationOpening = 'player' | 'npc'

export function pickRandomCharacterPair(
  characters: Character[],
): { playerId: string; otherId: string } | null {
  if (characters.length < 2) return null
  const pool = [...characters]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  return { playerId: pool[0]!.id, otherId: pool[1]!.id }
}

export function resolveCharacterPair(
  characters: Character[],
  playerId: string,
  otherId: string,
): { playerId: string; otherId: string } | null {
  let p = playerId
  let o = otherId
  if (!p || !o) {
    const random = pickRandomCharacterPair(characters)
    if (!random) return null
    p = random.playerId
    o = random.otherId
  }
  if (p === o) return null
  return { playerId: p, otherId: o }
}

function CharacterPickRow({
  character,
  selected,
  disabled,
  onSelect,
}: {
  character: Character
  selected: boolean
  disabled: boolean
  onSelect: (id: string) => void
}) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelect(selected ? '' : character.id)}
        className={cn(
          'flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm',
          selected
            ? 'bg-panel-elevated font-medium text-foreground'
            : 'text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground',
          disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
        )}
      >
        <span className="min-w-0 truncate">{character.name}</span>
      </button>
    </li>
  )
}

export function CharacterPickList({
  label,
  hint,
  characters,
  selectedId,
  disabledId,
  onSelect,
  scrollParent,
}: {
  label: string
  hint?: string
  characters: Character[]
  selectedId: string
  disabledId?: string
  onSelect: (id: string) => void
  /** When true, list grows in a parent OverlayScrollArea (no inner scroll cap). */
  scrollParent?: boolean
}) {
  return (
    <div className={labeledField}>
      <span className={cn('block', fieldCaption)}>{label}</span>
      {hint ? (
        <p className="mb-1 text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
      {characters.length === 0 ? (
        <p className="text-xs text-muted-foreground">No active characters.</p>
      ) : scrollParent ? (
        <ul className="space-y-0.5 rounded-lg border border-border bg-panel p-1">
          {characters.map((c) => (
            <CharacterPickRow
              key={c.id}
              character={c}
              selected={c.id === selectedId}
              disabled={c.id === disabledId}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : (
        <OverlayScrollArea
          layout="flow"
          className="max-h-48 rounded-lg border border-border bg-panel"
          viewportClassName="p-1"
        >
          <ul className="space-y-0.5">
            {characters.map((c) => (
              <CharacterPickRow
                key={c.id}
                character={c}
                selected={c.id === selectedId}
                disabled={c.id === disabledId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </OverlayScrollArea>
      )}
    </div>
  )
}

export function SimulationNewChatPanel({
  className,
  compact,
}: {
  className?: string
  compact?: boolean
}) {
  const project = useProjectStore((s) => s.project)
  const conv = useSimulationConversation()
  const [playerId, setPlayerId] = useState('')
  const [otherId, setOtherId] = useState('')

  if (!project) return null

  const active = project.characters.filter((c) => c.status === 'active')
  const canStart = active.length >= 2

  function begin(opening: ConversationOpening) {
    const pair = resolveCharacterPair(active, playerId, otherId)
    if (!pair) return
    setPlayerId(pair.playerId)
    setOtherId(pair.otherId)
    conv.startSession(pair.playerId, pair.otherId, { opening })
  }

  const pickLists = (
    <>
      <CharacterPickList
        label="You"
        hint="Leave unselected for random"
        characters={active}
        selectedId={playerId}
        disabledId={otherId || undefined}
        scrollParent={compact}
        onSelect={(id) => {
          setPlayerId(id)
          if (id === otherId) setOtherId('')
        }}
      />
      <CharacterPickList
        label="Other person"
        hint="Leave unselected for random"
        characters={active}
        selectedId={otherId}
        disabledId={playerId || undefined}
        scrollParent={compact}
        onSelect={setOtherId}
      />
    </>
  )

  const startButtons = (
    <div className="flex gap-2">
      <Button
        className="min-w-0 flex-1"
        variant="default"
        disabled={!canStart}
        onClick={() => begin('player')}
      >
        You start
      </Button>
      <Button
        className="min-w-0 flex-1"
        variant="default"
        disabled={!canStart}
        onClick={() => begin('npc')}
      >
        They start
      </Button>
    </div>
  )

  const header = (
    <>
      <p className={cn('font-medium', compact ? 'text-sm' : 'text-sm')}>
        New conversation
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Pick who you play and who you are talking to, or leave either blank for a
        random pick.
      </p>
    </>
  )

  if (compact) {
    return (
      <div className={cn('flex min-h-0 flex-col', className)}>
        <div className="shrink-0 px-3 pt-3">{header}</div>
        <OverlayScrollArea className="min-h-0 flex-1" viewportClassName="px-3 py-3">
          <div className="space-y-4">{pickLists}</div>
          {!canStart ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Need at least two active characters.
            </p>
          ) : null}
        </OverlayScrollArea>
        <div className="shrink-0 border-t border-border bg-panel p-3">
          {startButtons}
        </div>
      </div>
    )
  }

  return (
    <div className={cn(className)}>
      <div className="mb-4">{header}</div>
      <div className="space-y-4">{pickLists}</div>
      <div className="mt-4">{startButtons}</div>
      {!canStart ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Need at least two active characters.
        </p>
      ) : null}
    </div>
  )
}