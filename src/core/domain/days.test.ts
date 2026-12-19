import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { groupByDay, monthsByFirstDay } from './days'

describe('groupByDay', () => {
  it('puts the newest day first and keeps the order within a day', () => {
    const days = groupByDay([
      anEntry({ id: 'b', date: '2026-12-01' }),
      anEntry({ id: 'c', date: '2026-12-19' }),
      anEntry({ id: 'a', date: '2026-12-01' }),
    ])
    expect(days.map(({ date, entries }) => [date, entries.map(({ id }) => id)])).toEqual([
      ['2026-12-19', ['c']],
      ['2026-12-01', ['b', 'a']],
    ])
  })

  it('lists refunded entries without counting them', () => {
    const [day] = groupByDay([
      anEntry({ amount: 100 }),
      anEntry({ amount: 900, refundedAt: '2026-12-19T12:00:00.000Z' }),
      anEntry({ amount: 5000, type: 'income' }),
    ])
    expect(day?.entries).toHaveLength(3)
    expect(day?.summary).toEqual({ spent: 100, income: 5000, left: 4900 })
  })

  it('gives each day its own totals', () => {
    const days = groupByDay([
      anEntry({ date: '2026-12-19', amount: 100 }),
      anEntry({ date: '2026-12-18', amount: 250 }),
    ])
    expect(days.map(({ summary }) => summary.spent)).toEqual([100, 250])
  })

  it('is empty without entries', () => {
    expect(groupByDay([])).toEqual([])
  })
})

it('finds where each month starts in the list, with its spending', () => {
  const days = groupByDay([
    anEntry({ date: '2026-12-19', amount: 100 }),
    anEntry({ date: '2026-12-01', amount: 50 }),
    anEntry({ date: '2026-12-01', amount: 900, type: 'income' }),
    anEntry({ date: '2026-10-30', amount: 70 }),
  ])
  expect([...monthsByFirstDay(days, 1)]).toEqual([
    ['2026-12-19', { period: { start: '2026-12-01', end: '2026-12-31' }, spent: 150 }],
    ['2026-10-30', { period: { start: '2026-10-01', end: '2026-10-31' }, spent: 70 }],
  ])
})

it('follows months that start on another day', () => {
  const days = groupByDay([anEntry({ date: '2026-11-26' }), anEntry({ date: '2026-11-24' })])
  expect([...monthsByFirstDay(days, 25).values()].map(({ period }) => period.start)).toEqual([
    '2026-11-25',
    '2026-10-25',
  ])
})
