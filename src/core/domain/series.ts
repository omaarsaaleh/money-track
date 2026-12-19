import type { Entry } from './entry'
import { isInPeriod, periodContaining, previousPeriod, type Period } from './month'
import { summarize, type Summary } from './totals'

export type PeriodTotal = { period: Period; summary: Summary }

/** The last `count` months, oldest first. The last one contains `today`. */
export function recentPeriods(today: string, startDay: number, count: number): Period[] {
  const periods: Period[] = []
  let period = periodContaining(today, startDay)
  for (let i = 0; i < count; i++) {
    periods.unshift(period)
    period = previousPeriod(period, startDay)
  }
  return periods
}

export function totalsByPeriod(entries: Entry[], periods: Period[]): PeriodTotal[] {
  return periods.map((period) => ({
    period,
    summary: summarize(entries.filter((entry) => isInPeriod(entry.date, period))),
  }))
}
