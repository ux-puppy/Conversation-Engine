import type { ReactNode, Ref } from 'react'
import { cn } from '../lib/utils'
import { OverlayScrollArea } from './ui/overlay-scroll-area'

/** Fills the app main column without causing page-level scroll. */
export function PageLayout({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      {children}
    </div>
  )
}

/** Scrollable page body with Euclid overlay scrollbar. */
export function PageScroll({
  children,
  className,
  viewportClassName,
  viewportRef,
}: {
  children: ReactNode
  className?: string
  viewportClassName?: string
  viewportRef?: Ref<HTMLDivElement>
}) {
  return (
    <OverlayScrollArea
      className={cn('min-h-0 flex-1', className)}
      viewportClassName={viewportClassName}
      viewportRef={viewportRef}
    >
      {children}
    </OverlayScrollArea>
  )
}