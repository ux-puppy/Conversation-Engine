import { controlSurface } from '../../lib/controlSurface'
import { cn } from '../../lib/utils'
import { fieldCaption, labeledField } from '../../lib/fieldStyles'

const areaClassName = cn(
  'min-h-[80px] w-full rounded-lg border border-border px-2 py-1.5 text-sm font-medium text-foreground/80 outline-none focus-visible:ring-1 focus-visible:ring-border',
  controlSurface,
)

export function TextareaField({
  className,
  label,
  id,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
}) {
  const area = (
    <textarea id={id} className={cn(areaClassName, className)} {...props} />
  )
  if (!label) return area
  return (
    <div className={labeledField}>
      <label htmlFor={id} className={cn('block', fieldCaption)}>
        {label}
      </label>
      {area}
    </div>
  )
}

export function TextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(areaClassName, className)} {...props} />
}