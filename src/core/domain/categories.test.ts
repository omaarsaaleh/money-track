import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import {
  clearCategory,
  clearDeletedCategories,
  countEntriesInCategory,
  isActiveCategory,
  usesDeletedCategory,
} from './categories'
import type { Category } from './settings'

const food: Category = { id: 'food', type: 'spending', name: 'Food', hidden: false }
const gone: Category = { ...food, id: 'gone', deletedAt: '2026-12-01T00:00:00.000Z' }

describe('isActiveCategory', () => {
  it('is true for a shown or hidden category', () => {
    expect(isActiveCategory([food], 'food')).toBe(true)
    expect(isActiveCategory([{ ...food, hidden: true }], 'food')).toBe(true)
  })

  it('is false for a deleted or unknown one', () => {
    expect(isActiveCategory([food, gone], 'gone')).toBe(false)
    expect(isActiveCategory([food], 'other')).toBe(false)
  })
})

it('knows when an entry uses a deleted category', () => {
  expect(usesDeletedCategory(anEntry({ categoryId: 'gone' }), [food, gone])).toBe(true)
  expect(usesDeletedCategory(anEntry({ categoryId: 'food' }), [food, gone])).toBe(false)
  expect(usesDeletedCategory(anEntry(), [food, gone])).toBe(false)
})

it('counts only visible entries in the category', () => {
  const entries = [
    anEntry({ id: 'a', categoryId: 'food' }),
    anEntry({ id: 'b', categoryId: 'food', deletedAt: '2026-12-19T10:00:00.000Z' }),
    anEntry({ id: 'c', categoryId: 'other' }),
    anEntry({ id: 'd' }),
  ]
  expect(countEntriesInCategory(entries, 'food')).toBe(1)
})

describe('clearCategory', () => {
  const now = new Date('2026-12-19T12:00:00.000Z')

  it('returns every entry that used it, deleted ones too, without it', () => {
    const entries = [
      anEntry({ id: 'a', categoryId: 'food' }),
      anEntry({ id: 'b', categoryId: 'food', deletedAt: '2026-12-19T10:00:00.000Z' }),
      anEntry({ id: 'c', categoryId: 'other' }),
    ]
    const cleared = clearCategory(entries, 'food', now)
    expect(cleared.map(({ id }) => id)).toEqual(['a', 'b'])
    expect(cleared.every((entry) => !('categoryId' in entry))).toBe(true)
    expect(cleared[1]?.deletedAt).toBe('2026-12-19T10:00:00.000Z')
  })

  it('moves updatedAt forward, even when the clock is behind', () => {
    const later = '2026-12-20T00:00:00.000Z'
    const [a, b] = clearCategory(
      [
        anEntry({ id: 'a', categoryId: 'food' }),
        anEntry({ id: 'b', categoryId: 'food', updatedAt: later }),
      ],
      'food',
      now,
    )
    expect(a?.updatedAt).toBe(now.toISOString())
    expect(b?.updatedAt).toBe('2026-12-20T00:00:00.001Z')
  })
})

it('clears deleted categories from entries and keeps their updatedAt', () => {
  const entries = [
    anEntry({ id: 'a', categoryId: 'gone' }),
    anEntry({ id: 'b', categoryId: 'food' }),
    anEntry({ id: 'c' }),
  ]
  const result = clearDeletedCategories(entries, [food, gone])
  expect(result).toEqual([anEntry({ id: 'a' }), entries[1], entries[2]])
})
