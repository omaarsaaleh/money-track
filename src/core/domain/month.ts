/** A budget month. Both dates are included. */
export type Period = { start: string; end: string }

const DAY_MS = 24 * 60 * 60 * 1000

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const time = Date.parse(`${date}T00:00:00Z`)
  return !Number.isNaN(time) && toDate(time) === date
}

export function isValidStartDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= 31
}

/** The month containing `date`, when months start on `startDay` (1 to 31). */
export function periodContaining(date: string, startDay: number): Period {
  const year = Number(date.slice(0, 4))
  const month = Number(date.slice(5, 7))
  const startsThisMonth = date >= startOf(year, month, startDay)
  return periodFrom(year, startsThisMonth ? month : month - 1, startDay)
}

export function previousPeriod(period: Period, startDay: number): Period {
  return periodContaining(addDays(period.start, -1), startDay)
}

/**
 * The part of `previous` that matches how far `today` is into `current`.
 * Lets day 19 of this month be compared with day 19 of the last one.
 */
export function samePointIn(previous: Period, current: Period, today: string): Period {
  const end = addDays(previous.start, daysBetween(current.start, today))
  return { start: previous.start, end: end < previous.end ? end : previous.end }
}

/** Whole days from one date to another. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toTime(to) - toTime(from)) / DAY_MS)
}

export function isInPeriod(date: string, period: Period): boolean {
  return date >= period.start && date <= period.end
}

function periodFrom(year: number, month: number, startDay: number): Period {
  return {
    start: startOf(year, month, startDay),
    end: addDays(startOf(year, month + 1, startDay), -1),
  }
}

/** Short months start on their last day when they do not have `startDay`. */
function startOf(year: number, month: number, startDay: number): string {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return toDate(Date.UTC(year, month - 1, Math.min(startDay, lastDay)))
}

export function addDays(date: string, days: number): string {
  return toDate(toTime(date) + days * DAY_MS)
}

export function toTime(date: string): number {
  return Date.parse(`${date}T00:00:00Z`)
}

function toDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}
