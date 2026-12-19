import { daysBetween, isInPeriod, toTime, type Period } from '../../core/domain/month'

export function formatDay(date: string, today: string): string {
  const daysAgo = daysBetween(date, today)
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  return format(date, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...yearUnlessSame(date, today),
  }).replace(',', '')
}

/** "12 Dec", without the weekday. */
export function formatDayShort(date: string, today: string): string {
  return format(date, { day: 'numeric', month: 'short', ...yearUnlessSame(date, today) })
}

/** "December" for calendar months, "25 Nov – 24 Dec" for months that start on another day. */
export function formatMonth(period: Period, today: string): string {
  const isCurrent = isInPeriod(today, period)
  if (period.start.endsWith('-01')) {
    return format(period.start, { month: 'long', ...yearUnlessSame(period.start, today) })
  }
  const start = format(period.start, { day: 'numeric', month: 'short' })
  const year = isCurrent ? {} : yearUnlessSame(period.end, today)
  return `${start} – ${format(period.end, { day: 'numeric', month: 'short', ...year })}`
}

/** "Dec", for chart labels. A month from 25 Nov to 24 Dec is "Dec", because most of it is. */
export function formatMonthShort(period: Period): string {
  const startsLate = Number(period.start.slice(8)) > 15
  return format(startsLate ? period.end : period.start, { month: 'short' })
}

/** "1 entry" or "1,234 entries" */
export function formatEntryCount(count: number): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'entry' : 'entries'}`
}

function format(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toTime(date))
}

function yearUnlessSame(date: string, today: string): Intl.DateTimeFormatOptions {
  return date.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }
}
