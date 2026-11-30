import { colorsTabSurface } from '../../lib/controlSurface'
import { fieldCaption, labeledField } from '../../lib/fieldStyles'
import { cn } from '../../lib/utils'
import { SegmentedControl } from './segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select'
import { ControlTooltip } from './tooltip'

export type SelectOption = { value: string; label: string; tooltip?: string }

export const SELECT_NONE = '__none__'

type InspectorSelectProps = {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  label?: string
  tooltip?: string
  placeholder?: string
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  appearance?: 'default' | 'colors'
  className?: string
  /** Use segmented control when option count is below this (default 3). */
  segmentThreshold?: number
}

export function InspectorSelect({
  value,
  options,
  onChange,
  label,
  tooltip,
  placeholder = 'Select…',
  disabled,
  allowEmpty,
  emptyLabel = 'None',
  appearance = 'default',
  className,
  segmentThreshold = 3,
}: InspectorSelectProps) {
  const withEmpty = allowEmpty
    ? [{ value: SELECT_NONE, label: emptyLabel }, ...options]
    : options
  const selectValue = value || (allowEmpty ? SELECT_NONE : '')
  const useSegments =
    withEmpty.length > 0 && withEmpty.length < segmentThreshold

  const field = (
    <div className={cn(labeledField, className)}>
      {label ? (
        <span className={cn('block', fieldCaption)}>{label}</span>
      ) : null}
      {useSegments ? (
        <SegmentedControl
          options={withEmpty.map((o) => ({ value: o.value, label: o.label }))}
          value={selectValue}
          onChange={(v) =>
            onChange(v === SELECT_NONE && allowEmpty ? '' : v)
          }
          fullWidth
          compact
          disabled={disabled}
          className={cn(appearance === 'colors' && colorsTabSurface)}
        />
      ) : (
        <Select
          value={selectValue}
          onValueChange={(v) =>
            onChange(v === SELECT_NONE && allowEmpty ? '' : v)
          }
          disabled={disabled}
        >
          <SelectTrigger surface={appearance} className="w-full">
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
      )}
    </div>
  )

  return (
    <ControlTooltip content={tooltip} side="top" align="start">
      {field}
    </ControlTooltip>
  )
}