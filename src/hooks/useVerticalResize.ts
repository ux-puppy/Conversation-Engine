import { useCallback, useEffect, useState } from 'react'

type Options = {
  storageKey: string
  defaultPx: number
  minPx: number
  maxPx: number
}

function readStored(key: string, fallback: number, min: number, max: number) {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    const n = raw ? Number(raw) : fallback
    if (!Number.isFinite(n)) return fallback
    return Math.min(max, Math.max(min, n))
  } catch {
    return fallback
  }
}

/** Drag handle moves up to increase height (panel anchored to bottom). */
export function useVerticalResize({
  storageKey,
  defaultPx,
  minPx,
  maxPx,
}: Options) {
  const [heightPx, setHeightPx] = useState(() =>
    readStored(storageKey, defaultPx, minPx, maxPx),
  )

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(heightPx))
    } catch {
      /* ignore quota / privacy mode */
    }
  }, [storageKey, heightPx])

  const onResizePointerDown = useCallback(
    (clientY: number) => {
      const startY = clientY
      const startH = heightPx

      const onMove = (e: MouseEvent) => {
        const delta = startY - e.clientY
        setHeightPx(Math.min(maxPx, Math.max(minPx, startH + delta)))
      }
      const onUp = () => {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }

      document.body.style.cursor = 'ns-resize'
      document.body.style.userSelect = 'none'
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [heightPx, minPx, maxPx],
  )

  return { heightPx, onResizePointerDown }
}