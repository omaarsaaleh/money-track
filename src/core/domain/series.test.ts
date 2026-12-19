import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { recentPeriods, totalsByPeriod } from './series'

describe('recentPeriods', () => {
  it('lists months oldest first, ending with the current one', () => {
    expect(recentPeriods('2027-01-10', 1, 3)).toEqual([
      { start: '2026-11-01', end: '2026-11-30' },
      { start: '2026-12-01', end: '2026-12-31' },
      { start: '2027-01-01', end: '2027-01-31' },
    ])
  })

  it('follows the day the month starts', () => {
    expect(recentPeriods('2026-12-24', 25, 2)).toEqual([
      { start: '2026-10-25', end: '2026-11-24' },
      { start: '2026-11-25', end: '2026-12-24' },
    ])
  })
})

describe('totalsByPeriod', () => {
  it('puts each entry in its own month and keeps empty months', () => {
    const entries = [
      anEntry({ date: '2026-12-01', amount: 100 }),
      anEntry({ date: '2026-12-31', amount: 200 }),
      anEntry({ date: '2026-10-31', amount: 400 }),
      anEntry({ date: '2026-12-05', amount: 999, refundedAt: '2026-12-06T10:00:00.000Z' }),
      anEntry({ date: '2026-09-30', amount: 999 }),
    ]
    const totals = totalsByPeriod(entries, recentPeriods('2026-12-19', 1, 3))
    expect(totals.map(({ summary }) => summary.spent)).toEqual([400, 0, 300])
  })
})
