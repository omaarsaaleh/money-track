import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { filterEntries, type EntryFilters } from './filters'

const entries = [
  anEntry({
    id: 'sandwich',
    date: '2026-12-10',
    categoryId: 'food',
    merchant: 'Subway',
    via: 'Talabat',
  }),
  anEntry({ id: 'claude', date: '2026-12-12', merchant: 'Claude', via: 'App Store' }),
  anEntry({ id: 'taxi', date: '2026-12-15', categoryId: 'transport', note: 'Airport trip' }),
  anEntry({ id: 'salary', date: '2026-12-01', type: 'income' }),
  anEntry({ id: 'deleted', date: '2026-12-11', deletedAt: '2026-12-11T10:00:00.000Z' }),
  anEntry({ id: 'refunded', date: '2026-12-09', refundedAt: '2026-12-11T10:00:00.000Z' }),
]
const idsFor = (filters?: EntryFilters) => filterEntries(entries, filters).map(({ id }) => id)

describe('filterEntries', () => {
  it('lists everything except deleted entries, newest first', () => {
    expect(idsFor()).toEqual(['taxi', 'claude', 'sandwich', 'refunded', 'salary'])
  })

  it('puts the latest entry first within a day', () => {
    const early = anEntry({ id: 'early', createdAt: '2026-12-19T08:00:00.000Z' })
    const late = anEntry({ id: 'late', createdAt: '2026-12-19T20:00:00.000Z' })
    expect(filterEntries([early, late]).map(({ id }) => id)).toEqual(['late', 'early'])
  })

  it('filters by category, merchant and via', () => {
    expect(idsFor({ categoryId: 'food' })).toEqual(['sandwich'])
    expect(idsFor({ merchant: 'Claude' })).toEqual(['claude'])
    expect(idsFor({ via: 'Talabat' })).toEqual(['sandwich'])
    expect(idsFor({ merchant: 'subway' })).toEqual(['sandwich'])
  })

  it('filters by payment method', () => {
    const paid = [
      anEntry({ id: 'cash', paymentMethodId: 'cash' }),
      anEntry({ id: 'card', paymentMethodId: 'card' }),
      anEntry({ id: 'none' }),
    ]
    const idsPaidBy = (paymentMethodId: string | null) =>
      filterEntries(paid, { paymentMethodId }).map(({ id }) => id)
    expect(idsPaidBy('card')).toEqual(['card'])
    expect(idsPaidBy(null)).toEqual(['none'])
  })

  it('finds entries without a category', () => {
    expect(idsFor({ categoryId: null, type: 'spending' })).toEqual(['claude', 'refunded'])
  })

  it('includes both ends of a date range', () => {
    expect(idsFor({ from: '2026-12-10', to: '2026-12-12' })).toEqual(['claude', 'sandwich'])
  })

  it('searches merchant, via and notes, ignoring case', () => {
    expect(idsFor({ search: ' subWAY ' })).toEqual(['sandwich'])
    expect(idsFor({ search: 'app st' })).toEqual(['claude'])
    expect(idsFor({ search: 'airport' })).toEqual(['taxi'])
    expect(idsFor({ search: 'nothing' })).toEqual([])
  })

  it('combines filters', () => {
    expect(idsFor({ search: 'subway', categoryId: 'transport' })).toEqual([])
  })
})
