import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { summarize, totalsBy } from './totals'

const refunded = { refundedAt: '2026-12-19T12:00:00.000Z' }
const deleted = { deletedAt: '2026-12-19T12:00:00.000Z' }

describe('summarize', () => {
  it('is zero without entries', () => {
    expect(summarize([])).toEqual({ spent: 0, income: 0, left: 0 })
  })

  it('subtracts spending from income', () => {
    const entries = [
      anEntry({ type: 'income', amount: 3200000 }),
      anEntry({ amount: 25000 }),
      anEntry({ amount: 5050 }),
    ]
    expect(summarize(entries)).toEqual({ spent: 30050, income: 3200000, left: 3169950 })
  })

  it('can go below zero', () => {
    expect(summarize([anEntry({ amount: 500 })]).left).toBe(-500)
  })

  it('skips refunded and deleted entries', () => {
    const entries = [
      anEntry({ amount: 100 }),
      anEntry({ amount: 900, ...refunded }),
      anEntry({ amount: 700, ...deleted }),
    ]
    expect(summarize(entries).spent).toBe(100)
  })

  it('uses the cost in the main currency', () => {
    const entry = anEntry({ amount: 2000, currency: 'USD', amountInMain: 98000 })
    expect(summarize([entry]).spent).toBe(98000)
  })
})

describe('totalsBy', () => {
  const entries = [
    anEntry({ amount: 200, merchant: 'Subway', via: 'Talabat' }),
    anEntry({ amount: 150, merchant: 'Subway' }),
    anEntry({ amount: 400, merchant: 'Carrefour', via: 'Talabat' }),
    anEntry({ amount: 999, merchant: 'Subway', via: 'Talabat', ...refunded }),
    anEntry({ amount: 5000, type: 'income', merchant: 'Employer' }),
  ]

  it('counts the same entry toward its merchant and its via', () => {
    expect(totalsBy(entries, 'spending', 'merchant')).toEqual([
      { key: 'Carrefour', total: 400 },
      { key: 'Subway', total: 350 },
    ])
    expect(totalsBy(entries, 'spending', 'via')).toEqual([
      { key: 'Talabat', total: 600 },
      { key: null, total: 150 },
    ])
  })

  it('treats spellings that differ only in case as one merchant or via', () => {
    const mixed = [
      anEntry({ amount: 100, merchant: 'Subway', via: 'Talabat' }),
      anEntry({ amount: 50, merchant: 'subway', via: 'TALABAT' }),
    ]
    expect(totalsBy(mixed, 'spending', 'merchant')).toEqual([{ key: 'Subway', total: 150 }])
    expect(totalsBy(mixed, 'spending', 'via')).toEqual([{ key: 'Talabat', total: 150 }])
  })

  it('keeps income separate from spending', () => {
    expect(totalsBy(entries, 'income', 'merchant')).toEqual([{ key: 'Employer', total: 5000 }])
  })

  it('adds up to the total spent', () => {
    const sum = totalsBy(entries, 'spending', 'categoryId').reduce((n, { total }) => n + total, 0)
    expect(sum).toBe(summarize(entries).spent)
  })
})
