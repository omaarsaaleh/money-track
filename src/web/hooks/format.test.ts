import { describe, expect, it } from 'vitest'
import { formatDay, formatMonth, formatMonthShort } from './format'

const today = '2026-12-19'

describe('formatDay', () => {
  it.each([
    ['2026-12-19', 'Today'],
    ['2026-12-18', 'Yesterday'],
    ['2026-12-12', 'Sat 12 Dec'],
    ['2026-12-20', 'Sun 20 Dec'],
    ['2025-12-31', 'Wed 31 Dec 2025'],
  ])('shows %s as %s', (date, expected) => {
    expect(formatDay(date, today)).toBe(expected)
  })
})

describe('formatMonth', () => {
  it('names calendar months', () => {
    expect(formatMonth({ start: '2026-12-01', end: '2026-12-31' }, today)).toBe('December')
    expect(formatMonth({ start: '2025-12-01', end: '2025-12-31' }, today)).toBe('December 2025')
  })

  it('shows both dates when the month starts on another day', () => {
    expect(formatMonth({ start: '2026-11-25', end: '2026-12-24' }, today)).toBe('25 Nov – 24 Dec')
    expect(formatMonth({ start: '2025-11-25', end: '2025-12-24' }, today)).toBe(
      '25 Nov – 24 Dec 2025',
    )
  })
})

describe('formatMonthShort', () => {
  it('uses the month that holds most of the days', () => {
    expect(formatMonthShort({ start: '2026-12-01', end: '2026-12-31' })).toBe('Dec')
    expect(formatMonthShort({ start: '2026-11-25', end: '2026-12-24' })).toBe('Dec')
    expect(formatMonthShort({ start: '2026-12-10', end: '2027-01-09' })).toBe('Dec')
  })
})
