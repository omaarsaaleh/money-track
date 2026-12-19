import type { Entry } from './entry'
import { periodContaining, type Period } from './month'
import { summarize, type Summary } from './totals'

export type Day = { date: string; entries: Entry[]; summary: Summary }

export type MonthTotal = { period: Period; spent: number }

/** Groups entries by date, newest day first. Entries keep their order within a day. */
export function groupByDay(entries: Entry[]): Day[] {
  const days = new Map<string, Entry[]>()
  for (const entry of entries) {
    const day = days.get(entry.date)
    if (day) day.push(entry)
    else days.set(entry.date, [entry])
  }
  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayEntries]) => ({ date, entries: dayEntries, summary: summarize(dayEntries) }))
}

/**
 * The month each part of the list belongs to, found by the date of its first day. `days` must be
 * newest first. Spending covers all of the month's days in the list.
 */
export function monthsByFirstDay(days: Day[], startDay: number): Map<string, MonthTotal> {
  const months = new Map<string, MonthTotal>()
  let current: MonthTotal | undefined
  for (const { date, summary } of days) {
    if (!current || date < current.period.start) {
      current = { period: periodContaining(date, startDay), spent: 0 }
      months.set(date, current)
    }
    current.spent += summary.spent
  }
  return months
}
