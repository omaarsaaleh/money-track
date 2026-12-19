import { useMemo } from 'react'
import type { Entry } from '../../core/domain/entry'
import { filterEntries, type EntryFilters } from '../../core/domain/filters'
import {
  daysBetween,
  isInPeriod,
  periodContaining,
  previousPeriod,
  samePointIn,
  type Period,
} from '../../core/domain/month'
import { dailySpending, daysSoFar, spendingChange } from '../../core/domain/pulse'
import { recentPeriods, totalsByPeriod, type PeriodTotal } from '../../core/domain/series'
import { summarize, totalsBy } from '../../core/domain/totals'
import { useData } from './data'
import { useToday } from './today'

const MONTHS_SHOWN = 6

type OverviewFilters = Omit<EntryFilters, 'from' | 'to'>

const NO_FILTERS: OverviewFilters = {}

/** The Overview figures. `monthsBack` is 0 for the current month. */
export function useOverview(monthsBack: number, filters: OverviewFilters = NO_FILTERS) {
  const { entries, settings } = useData()
  const today = useToday()
  const startDay = settings.monthStartDay
  return useMemo(
    () => buildOverview(filterEntries(entries, filters), { today, startDay, monthsBack }),
    [entries, filters, today, startDay, monthsBack],
  )
}

/** One month in the charts. `days` is the spending per day, up to today. */
export type MonthInSeries = PeriodTotal & { monthsBack: number; days: number[] }

/**
 * The six months around the chosen one, oldest first. They move six at a time, so the charts
 * stay still when one of their months is chosen.
 */
export function useMonthSeries(
  monthsBack: number,
  filters: OverviewFilters = NO_FILTERS,
): MonthInSeries[] {
  const { entries, settings } = useData()
  const today = useToday()
  const startDay = settings.monthStartDay
  const newest = monthsBack - (monthsBack % MONTHS_SHOWN)
  return useMemo(() => {
    const matching = filterEntries(entries, filters)
    const periods = recentPeriods(today, startDay, newest + MONTHS_SHOWN).slice(0, MONTHS_SHOWN)
    return totalsByPeriod(matching, periods).map((month, index) => ({
      ...month,
      monthsBack: newest + MONTHS_SHOWN - 1 - index,
      days: daysSoFar(dailySpending(matching, month.period), month.period, today),
    }))
  }, [entries, filters, today, startDay, newest])
}

/**
 * Spending per day in the month of `date`, and where `date` is in it. `exceptId` leaves out the
 * entry that is being edited, and `adding` is the spending typed in its place.
 */
export function useMonthAround(date: string, exceptId?: string, adding = 0) {
  const { entries, settings } = useData()
  const startDay = settings.monthStartDay
  const month = useMemo(() => {
    const period = periodContaining(date, startDay)
    const inMonth = entries.filter((entry) => isInPeriod(entry.date, period))
    const others = inMonth.filter(({ id }) => id !== exceptId)
    return {
      period,
      inMonth,
      days: dailySpending(others, period),
      day: daysBetween(period.start, date),
    }
  }, [entries, startDay, date, exceptId])
  const { inMonth, ...rest } = month
  const spent = useMemo(
    () => spendingChange(inMonth, exceptId, adding),
    [inMonth, exceptId, adding],
  )
  return { ...rest, spent }
}

/** The current and the previous month, following the chosen start day. */
export function useMonths(): { current: Period; previous: Period } {
  const { monthStartDay } = useData().settings
  const today = useToday()
  return useMemo(() => {
    const current = periodContaining(today, monthStartDay)
    return { current, previous: previousPeriod(current, monthStartDay) }
  }, [today, monthStartDay])
}

function buildOverview(
  entries: Entry[],
  { today, startDay, monthsBack }: { today: string; startDay: number; monthsBack: number },
) {
  let period = periodContaining(today, startDay)
  for (let i = 0; i < monthsBack; i++) period = previousPeriod(period, startDay)
  const previous = previousPeriod(period, startDay)

  // This month is not over, so both sides of the comparison stop at the same day.
  const isCurrent = monthsBack === 0
  const soFar = isCurrent ? { start: period.start, end: today } : period
  const comparedWith = isCurrent ? samePointIn(previous, period, today) : previous

  const inside = ({ start, end }: Period) => filterEntries(entries, { from: start, to: end })
  const current = inside(period)

  return {
    period,
    summary: summarize(current),
    /** Compare this with `previousSpent`. It leaves out entries dated after today. */
    spentToCompare: summarize(inside(soFar)).spent,
    previousSpent: summarize(inside(comparedWith)).spent,
    comparedWith,
    spendingByCategory: totalsBy(current, 'spending', 'categoryId'),
    incomeByCategory: totalsBy(current, 'income', 'categoryId'),
  }
}
