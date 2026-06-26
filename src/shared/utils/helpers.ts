/**
 * General utility functions.
 * @module shared/utils/helpers
 */

/**
 * Generate a UUID v4.
 * @returns Random UUID string
 */
export function generateId(): string {
  return crypto.randomUUID()
}

/**
 * Format milliseconds to human-readable duration.
 * @param ms - Duration in milliseconds
 * @returns Formatted string like "5m 30s"
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${seconds}s`
}

/**
 * Format a date string for display.
 * @param dateStr - ISO date string
 * @returns Formatted date
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Format time for display.
 * @param dateStr - ISO date string
 * @returns Formatted time
 */
export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Calculate win percentage.
 * @param wins - Number of wins
 * @param gamesPlayed - Total games played
 * @returns Win percentage (0-100)
 */
export function winPercentage(wins: number, gamesPlayed: number): number {
  if (gamesPlayed === 0) return 0
  return Math.round((wins / gamesPlayed) * 100)
}

/**
 * Capitalize first letter of a string.
 * @param str - Input string
 * @returns Capitalized string
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Debounce a function call.
 * @param fn - Function to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

/**
 * Deep clone a JSON-serializable object.
 * @param obj - Object to clone
 * @returns Deep clone
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}
