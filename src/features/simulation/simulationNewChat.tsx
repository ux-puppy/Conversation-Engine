import { useState } from 'react'
import { Button } from '../../components/ui/Button'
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

export function CharacterPickList({
  label,
  hint,
  characters,
  selectedId,
  disabledId,
  onSelect,
}: {
  label: string
  hint?: string
  characters: Character[]
  selectedId: string
  disabledId?: string
  onSelect: (id: string) => void
}) {
  return (
    <div className={labeledField}>
      <span className={cn('block', fieldCaption)}>{label}</span>
      {hint ? (
        <p className="mb-1 text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
      {characters.length === 0 ? (
        <p className="text-xs text-muted-foreground">No active characters.</p>
      ) : (
        <ul className="max-h-40 space-y-0.5 overflow-y-auto rounded-lg border border-border bg-panel p-1">
          {characters.map((c) => {
            const selected = c.id === selectedId
            const disabled = c.id === disabledId
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(selected ? '' : c.id)}
                  className={cn(
                    'flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm',
                    selected
                      ? 'bg-panel-elevated font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground',
                    disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
                  )}
                >
                  <span className="min-w-0 truncate">{c.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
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

  return (
    <div className={cn(className)}>
      <p className={cn('font-medium', compact ? 'mb-2 text-sm' : 'mb-3 text-sm')}>
        New conversation
      </p>
      <p className="mb-4 text-xs text-muted-foreground">
        Pick who you play (optional) and who you are talking to. Leave blank and
        start will pick two random active characters.
      </p>
      <div className="space-y-4">
        <CharacterPickList
          label="You"
          hint="Leave unselected for random"
          characters={active}
          selectedId={playerId}
          disabledId={otherId || undefined}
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
          onSelect={setOtherId}
        />
        <div className={cn('flex gap-2', compact ? 'flex-col' : 'flex-wrap')}>
          <Button
            className="min-w-0 flex-1"
            disabled={!canStart}
            onClick={() => begin('player')}
          >
            You start
          </Button>
          <Button
            className="min-w-0 flex-1"
            variant="secondary"
            disabled={!canStart}
            onClick={() => begin('npc')}
          >
            They start
          </Button>
        </div>
        {!canStart ? (
          <p className="text-xs text-muted-foreground">
            Need at least two active characters.
          </p>
        ) : null}
      </div>
    </div>
  )
}