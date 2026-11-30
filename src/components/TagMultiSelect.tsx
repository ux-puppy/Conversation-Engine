import { useMemo, useState } from 'react'
import { ToggleChipGroup } from './ui/toggle-chip-group'
import { Button } from './ui/Button'
import { Input, Label } from './ui/Input'

export function TagMultiSelect({
  label = 'Tags',
  value,
  onChange,
  suggestions,
  hint,
}: {
  label?: string
  value: string[]
  onChange: (tags: string[]) => void
  suggestions: string[]
  hint?: string
}) {
  const [draft, setDraft] = useState('')

  const options = useMemo(() => {
    const all = new Set([...suggestions, ...value])
    return [...all].sort((a, b) => a.localeCompare(b)).map((t) => ({
      value: t,
      label: t,
    }))
  }, [suggestions, value])

  function addCustom() {
    const tag = draft.trim()
    if (!tag) return
    if (!value.includes(tag)) onChange([...value, tag])
    setDraft('')
  }

  return (
    <div>
      <Label>{label}</Label>
      {hint ? (
        <p className="mb-1.5 text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
      {options.length > 0 ? (
        <ToggleChipGroup
          multiple
          className="mt-1.5"
          options={options}
          value={value}
          onChange={(next) => onChange((next ?? []) as string[])}
        />
      ) : (
        <p className="mt-1 text-[11px] text-muted-foreground">
          No tags in the project yet — add one below.
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Input
          className="min-w-0 flex-1"
          placeholder="New tag…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addCustom()
            }
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={!draft.trim()}
          onClick={addCustom}
        >
          Add
        </Button>
      </div>
    </div>
  )
}