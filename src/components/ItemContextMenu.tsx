import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from './ui/context-menu'

export type ContextMenuAction = {
  id: string
  label: string
  onSelect: () => void
  variant?: 'default' | 'danger'
  disabled?: boolean
  separatorBefore?: boolean
}

type ItemContextMenuProps = {
  label?: string
  children: React.ReactNode
  items: ContextMenuAction[]
  /** When false, only right-click opens the menu (default true). */
  asChild?: boolean
}

export function ItemContextMenu({
  label,
  children,
  items,
  asChild = true,
}: ItemContextMenuProps) {
  const enabled = items.filter((i) => !i.disabled)
  if (enabled.length === 0) return <>{children}</>

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild={asChild}>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        {label ? (
          <>
            <ContextMenuLabel>{label}</ContextMenuLabel>
            <ContextMenuSeparator className="my-1 h-px bg-border" />
          </>
        ) : null}
        {items.map((item) => (
          <span key={item.id}>
            {item.separatorBefore ? (
              <ContextMenuSeparator className="my-1 h-px bg-border" />
            ) : null}
            <ContextMenuItem
              disabled={item.disabled}
              variant={item.variant}
              onSelect={(e) => {
                e.preventDefault()
                item.onSelect()
              }}
            >
              {item.label}
            </ContextMenuItem>
          </span>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  )
}