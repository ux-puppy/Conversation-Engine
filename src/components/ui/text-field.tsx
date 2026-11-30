import { controlSurface } from '../../lib/controlSurface'
import { cn } from '../../lib/utils'
import { fieldCaption, labeledField } from '../../lib/fieldStyles'

const inputClassName = cn(
  'h-[30px] w-full rounded-lg border border-border px-2 text-sm font-medium text-foreground/80 outline-none focus-visible:ring-1 focus-visible:ring-border',
  controlSurface,
)

type TextFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'className'
> & {
  className?: string
  /** When set, wraps in labeled field block */
  label?: string
}

export function TextField({ className, label, id, ...props }: TextFieldProps) {
  const input = (
    <input id={id} className={cn(inputClassName, className)} {...props} />
  )
  if (!label) return input
  return (
    <div className={labeledField}>
      <label htmlFor={id} className={cn('block', fieldCaption)}>
        {label}
      </label>
      {input}
    </div>
  )
}

/** Unstyled Euclid-styled input for compact rows (CollectionView search, etc.) */
export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClassName, className)} {...props} />
}