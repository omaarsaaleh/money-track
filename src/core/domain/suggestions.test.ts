import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { lastEntryFor, namesUsed } from './suggestions'

const entries = [
  anEntry({ id: 'old', date: '2026-12-01', merchant: 'subway', via: 'Talabat' }),
  anEntry({ id: 'new', date: '2026-12-10', merchant: 'Subway' }),
  anEntry({ id: 'shop', date: '2026-12-05', merchant: 'Carrefour', via: 'Talabat' }),
  anEntry({ id: 'plain', date: '2026-12-12' }),
  anEntry({ id: 'salary', date: '2026-12-11', type: 'income', merchant: 'Employer' }),
  anEntry({
    id: 'deleted',
    date: '2026-12-15',
    merchant: 'Subway',
    via: 'Elmenus',
    deletedAt: '2026-12-15T10:00:00.000Z',
  }),
]

describe('namesUsed', () => {
  it('lists each name once, most recently used first, with its latest spelling', () => {
    expect(namesUsed(entries, 'merchant', 'spending')).toEqual(['Subway', 'Carrefour'])
  })

  it('skips deleted entries', () => {
    expect(namesUsed(entries, 'via', 'spending')).toEqual(['Talabat'])
  })

  it('keeps income separate', () => {
    expect(namesUsed(entries, 'merchant', 'income')).toEqual(['Employer'])
  })
})

describe('lastEntryFor', () => {
  it('finds the latest entry that is not deleted, ignoring case', () => {
    expect(lastEntryFor(entries, ' SUBWAY ', 'spending')?.id).toBe('new')
  })

  it('finds nothing for an unknown or blank merchant, or another type', () => {
    expect(lastEntryFor(entries, 'Sub', 'spending')).toBeUndefined()
    expect(lastEntryFor(entries, '', 'spending')).toBeUndefined()
    expect(lastEntryFor(entries, 'Subway', 'income')).toBeUndefined()
  })
})
