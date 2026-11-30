import { cn } from '../../lib/utils'

type Option<T extends string> = { value: T; label: string }

export function ToggleChipGroup<T extends string>({
  options,
  value,
  multiple,
  onChange,
  className,
}: {
  options: Option<T>[]
  value: T | T[] | undefined
  multiple?: boolean
  onChange: (next: T | T[] | undefined) => void
  className?: string
}) {
  const selected = new Set(
    multiple
      ? (value as T[] | undefined) ?? []
      : value
        ? [value as T]
        : [],
  )

  function toggle(opt: T) {
    if (multiple) {
      const cur = new Set((value as T[] | undefined) ?? [])
      if (cur.has(opt)) cur.delete(opt)
      else cur.add(opt)
      onChange([...cur])
      return
    }
    onChange(selected.has(opt) ? undefined : opt)
  }

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((o) => {
        const on = selected.has(o.value)
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => toggle(o.value)}
            className={cn(
              'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
              on
                ? 'border-foreground/30 bg-panel-elevated text-foreground'
                : 'border-border bg-panel text-muted-foreground hover:border-foreground/20 hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}