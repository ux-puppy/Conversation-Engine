import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function tierLabel(tier: string): string {
  return tier.replace('_', ' ')
}

/** Display a number with at most two fractional digits. */
export function formatNum(n: number, options?: { signed?: boolean }): string {
  const text = n.toLocaleString(undefined, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  })
  if (options?.signed && n > 0) return `+${text}`
  return text
}

export function moodEmoji(mood: number): string {
  if (mood >= 50) return '😊'
  if (mood >= 15) return '🙂'
  if (mood >= -15) return '😐'
  if (mood >= -50) return '😕'
  return '😞'
}