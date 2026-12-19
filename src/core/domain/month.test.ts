import { describe, expect, it } from 'vitest'
import { isInPeriod, isValidDate, periodContaining, previousPeriod, samePointIn } from './month'

describe('periodContaining', () => {
  it('is the calendar month when months start on the 1st', () => {
    expect(periodContaining('2026-12-19', 1)).toEqual({ start: '2026-12-01', end: '2026-12-31' })
  })

  it('starts on payday', () => {
    expect(periodContaining('2026-12-25', 25)).toEqual({ start: '2026-12-25', end: '2027-01-24' })
    expect(periodContaining('2026-12-24', 25)).toEqual({ start: '2026-11-25', end: '2026-12-24' })
  })

  it('crosses into the previous year', () => {
    expect(periodContaining('2027-01-10', 25)).toEqual({ start: '2026-12-25', end: '2027-01-24' })
  })

  it('starts on the last day of months that are too short', () => {
    expect(periodContaining('2027-02-28', 31)).toEqual({ start: '2027-02-28', end: '2027-03-30' })
    expect(periodContaining('2028-02-29', 30)).toEqual({ start: '2028-02-29', end: '2028-03-29' })
  })

  it.each([1, 15, 29, 30, 31])('leaves no gaps or overlaps when starting on day %i', (startDay) => {
    let period = periodContaining('2028-12-31', startDay)
    for (let i = 0; i < 36; i++) {
      const previous = previousPeriod(period, startDay)
      const dayAfter = new Date(Date.parse(previous.end) + 86_400_000).toISOString().slice(0, 10)
      expect(dayAfter).toBe(period.start)
      period = previous
    }
  })
})

describe('samePointIn', () => {
  const compare = (today: string) => {
    const current = periodContaining(today, 1)
    return samePointIn(previousPeriod(current, 1), current, today)
  }

  it('stops at the same day of the previous month', () => {
    expect(compare('2026-12-19')).toEqual({ start: '2026-11-01', end: '2026-11-19' })
  })

  it('never goes past the end of a shorter month', () => {
    expect(compare('2027-03-31')).toEqual({ start: '2027-02-01', end: '2027-02-28' })
  })
})

it('includes both ends of a period', () => {
  const period = { start: '2026-12-01', end: '2026-12-31' }
  expect(isInPeriod('2026-12-01', period)).toBe(true)
  expect(isInPeriod('2026-12-31', period)).toBe(true)
  expect(isInPeriod('2027-01-01', period)).toBe(false)
})

it('rejects dates that do not exist', () => {
  expect(isValidDate('2028-02-29')).toBe(true)
  expect(isValidDate('2026-02-29')).toBe(false)
  expect(isValidDate('2026-13-01')).toBe(false)
  expect(isValidDate('19/12/2026')).toBe(false)
})
