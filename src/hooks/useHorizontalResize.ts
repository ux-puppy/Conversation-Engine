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

/** Drag handle on the left edge: drag left to widen, right to narrow. */
export function useHorizontalResize({
  storageKey,
  defaultPx,
  minPx,
  maxPx,
}: Options) {
  const [widthPx, setWidthPx] = useState(() =>
    readStored(storageKey, defaultPx, minPx, maxPx),
  )

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(widthPx))
    } catch {
      /* ignore */
    }
  }, [storageKey, widthPx])

  const onResizePointerDown = useCallback(
    (clientX: number) => {
      const startX = clientX
      const startW = widthPx

      const onMove = (e: MouseEvent) => {
        const delta = startX - e.clientX
        setWidthPx(Math.min(maxPx, Math.max(minPx, startW + delta)))
      }
      const onUp = () => {
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }

      document.body.style.cursor = 'ew-resize'
      document.body.style.userSelect = 'none'
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [widthPx, minPx, maxPx],
  )

  return { widthPx, onResizePointerDown }
}