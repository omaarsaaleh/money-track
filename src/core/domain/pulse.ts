import type { Entry } from './entry'
import { countsTowardTotals } from './entry'
import { daysBetween, isInPeriod, type Period } from './month'

/** Spending for each day of the month, starting with its first day. */
export function dailySpending(entries: Entry[], period: Period): number[] {
  const days = Array.from({ length: daysBetween(period.start, period.end) + 1 }, () => 0)
  for (const entry of entries) {
    if (!isSpending(entry) || !isInPeriod(entry.date, period)) continue
    const day = daysBetween(period.start, entry.date)
    days[day] = (days[day] ?? 0) + entry.amountInMain
  }
  return days
}

/** Leaves out the days after `today`, unless something is already dated later. */
export function daysSoFar(days: number[], period: Period, today: string): number[] {
  const elapsed = daysBetween(period.start, today) + 1
  return days.filter((_, day) => day < elapsed || days.slice(day).some((spent) => spent > 0))
}

/**
 * The spending in `entries` now, and once the entry `replacedId` is replaced by `adding`. Pass
 * `adding` as 0 for income, which is not spending.
 */
export function spendingChange(
  entries: Entry[],
  replacedId: string | undefined,
  adding: number,
): { before: number; after: number } {
  let before = 0
  let replaced = 0
  for (const entry of entries) {
    if (!isSpending(entry)) continue
    before += entry.amountInMain
    if (entry.id === replacedId) replaced += entry.amountInMain
  }
  return { before, after: before - replaced + adding }
}

export function highestSpending(entries: Entry[]): number {
  return entries.reduce(
    (highest, entry) => (isSpending(entry) ? Math.max(highest, entry.amountInMain) : highest),
    0,
  )
}

/**
 * How tall a peak is, from 0 to 1. The square root keeps small purchases visible next to rent,
 * so peaks show which is larger, but not by how much.
 */
export function peakHeight(amount: number, highest: number): number {
  return highest > 0 ? Math.sqrt(Math.min(amount / highest, 1)) : 0
}

function isSpending(entry: Entry): boolean {
  return entry.type === 'spending' && countsTowardTotals(entry)
}
