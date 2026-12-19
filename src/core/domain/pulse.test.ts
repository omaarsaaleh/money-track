import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { dailySpending, daysSoFar, highestSpending, peakHeight, spendingChange } from './pulse'

const december = { start: '2026-12-01', end: '2026-12-31' }

describe('dailySpending', () => {
  it('adds up each day, from the first to the last of the month', () => {
    const days = dailySpending(
      [
        anEntry({ date: '2026-12-01', amount: 100 }),
        anEntry({ date: '2026-12-01', amount: 50 }),
        anEntry({ date: '2026-12-31', amount: 70 }),
        anEntry({ date: '2026-11-30', amount: 999 }),
      ],
      december,
    )
    expect(days).toHaveLength(31)
    expect([days[0], days[1], days[30]]).toEqual([150, 0, 70])
  })

  it('counts the cost in the main currency', () => {
    const entry = anEntry({ date: '2026-12-02', amount: 2000, amountInMain: 98000 })
    expect(dailySpending([entry], december)[1]).toBe(98000)
  })

  it('skips income, refunded and deleted entries', () => {
    const skipped = [
      anEntry({ type: 'income' }),
      anEntry({ refundedAt: '2026-12-19T10:00:00.000Z' }),
      anEntry({ deletedAt: '2026-12-19T10:00:00.000Z' }),
    ]
    expect(dailySpending(skipped, december).every((spent) => spent === 0)).toBe(true)
    expect(highestSpending(skipped)).toBe(0)
  })

  it('follows months that start on another day', () => {
    const period = { start: '2026-11-25', end: '2026-12-24' }
    const days = dailySpending([anEntry({ date: '2026-12-01', amount: 30 })], period)
    expect(days).toHaveLength(30)
    expect(days[6]).toBe(30)
  })
})

describe('daysSoFar', () => {
  it('stops today', () => {
    expect(daysSoFar([5, 0, 0, 0], december, '2026-12-02')).toEqual([5, 0])
  })

  it('keeps going to an entry that is dated later', () => {
    expect(daysSoFar([5, 0, 0, 9, 0], december, '2026-12-02')).toEqual([5, 0, 0, 9])
  })

  it('keeps all of a month that is over', () => {
    expect(daysSoFar([5, 0, 0], december, '2027-02-01')).toEqual([5, 0, 0])
  })
})

it('finds the highest spending', () => {
  const entries = [anEntry({ amount: 30 }), anEntry({ amount: 80 })]
  expect(highestSpending(entries)).toBe(80)
})

it('turns amounts into peaks between 0 and 1', () => {
  expect(peakHeight(0, 100)).toBe(0)
  expect(peakHeight(25, 100)).toBe(0.5)
  expect(peakHeight(100, 100)).toBe(1)
  expect(peakHeight(200, 100)).toBe(1)
  expect(peakHeight(0, 0)).toBe(0)
})

describe('spendingChange', () => {
  const entries = [
    anEntry({ id: 'a', amount: 100 }),
    anEntry({ id: 'b', amount: 40 }),
    anEntry({ id: 'c', type: 'income', amount: 500 }),
    anEntry({ id: 'd', amount: 70, refundedAt: '2026-12-19T10:00:00.000Z' }),
  ]

  it('adds a new entry to the spending', () => {
    expect(spendingChange(entries, undefined, 25)).toEqual({ before: 140, after: 165 })
  })

  it('replaces the entry being edited', () => {
    expect(spendingChange(entries, 'a', 60)).toEqual({ before: 140, after: 100 })
  })

  it('stays the same when nothing is typed', () => {
    expect(spendingChange(entries, undefined, 0)).toEqual({ before: 140, after: 140 })
  })
})
