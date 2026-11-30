import { cn } from '../../lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select'
import { SELECT_NONE, type SelectOption } from './inspector-select'

type CompactSelectProps = {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  triggerClassName?: string
}

export function CompactSelect({
  value,
  options,
  onChange,
  placeholder = 'Select…',
  disabled,
  allowEmpty,
  emptyLabel = 'None',
  className,
  triggerClassName,
}: CompactSelectProps) {
  const withEmpty = allowEmpty
    ? [{ value: SELECT_NONE, label: emptyLabel }, ...options]
    : options
  const selectValue = value || (allowEmpty ? SELECT_NONE : '')

  return (
    <div className={cn('min-w-0', className)}>
      <Select
        value={selectValue}
        onValueChange={(v) =>
          onChange(v === SELECT_NONE && allowEmpty ? '' : v)
        }
        disabled={disabled}
      >
        <SelectTrigger className={cn('w-full min-w-[100px]', triggerClassName)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {withEmpty.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}