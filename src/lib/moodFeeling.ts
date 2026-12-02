/** Short label for UI (mood −100…100). */
export function formatFeelingMood(mood: number): string {
  if (mood >= 40) return `upbeat (${mood})`
  if (mood >= 15) return `okay (${mood})`
  if (mood >= -15) return `flat (${mood})`
  return `low (${mood})`
}