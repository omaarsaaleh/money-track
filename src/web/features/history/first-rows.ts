import type { Day } from '../../../core/domain/days'

/** The first `limit` entries. A day that is cut short keeps its full total. */
export function firstRows(days: Day[], limit: number): Day[] {
  const shown: Day[] = []
  let left = limit
  for (const day of days) {
    if (left <= 0) break
    shown.push(day.entries.length > left ? { ...day, entries: day.entries.slice(0, left) } : day)
    left -= day.entries.length
  }
  return shown
}
