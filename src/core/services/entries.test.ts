import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../domain/settings'
import { createMemoryStorage } from '../storage/memory'
import type { EntryRepository } from '../storage/repository'
import { createEntryService, type EntryService } from './entries'

let repository: EntryRepository
let service: EntryService
let clock: string

beforeEach(() => {
  let count = 0
  clock = '2026-12-19T10:00:00.000Z'
  repository = createMemoryStorage().entries
  service = createEntryService({
    repository,
    getSettings: async () => ({
      ...DEFAULT_SETTINGS,
      categories: [
        ...DEFAULT_SETTINGS.categories,
        { id: 'gone', type: 'spending', name: 'Gone', hidden: false, deletedAt: clock },
      ],
    }),
    newId: () => `id-${++count}`,
    now: () => new Date(clock),
    today: () => clock.slice(0, 10),
  })
})

describe('addEntry', () => {
  it('leaves out a deleted or unknown category', async () => {
    const gone = await service.addEntry({ type: 'spending', amount: 100, categoryId: 'gone' })
    const unknown = await service.addEntry({ type: 'spending', amount: 100, categoryId: 'x' })
    const food = await service.addEntry({ type: 'spending', amount: 100, categoryId: 'food' })
    expect(gone.categoryId).toBeUndefined()
    expect(unknown.categoryId).toBeUndefined()
    expect(food.categoryId).toBe('food')
  })

  it('needs only a type and an amount', async () => {
    const entry = await service.addEntry({ type: 'spending', amount: 12550 })
    expect(entry).toEqual({
      id: 'id-1',
      type: 'spending',
      amount: 12550,
      currency: 'EGP',
      amountInMain: 12550,
      date: '2026-12-19',
      createdAt: clock,
      updatedAt: clock,
    })
    expect(await repository.get('id-1')).toEqual(entry)
  })

  it('trims text and drops blank fields', async () => {
    const entry = await service.addEntry({
      type: 'spending',
      amount: 100,
      merchant: ' Subway ',
      note: '  ',
    })
    expect(entry.merchant).toBe('Subway')
    expect(entry).not.toHaveProperty('note')
  })

  it('has no via for income', async () => {
    const entry = await service.addEntry({ type: 'income', amount: 100, via: 'Talabat' })
    expect(entry).not.toHaveProperty('via')
  })

  it('needs the main currency cost for other currencies', async () => {
    const input = { type: 'spending', amount: 2000, currency: 'USD' } as const
    await expect(service.addEntry(input)).rejects.toMatchObject({ field: 'amountInMain' })
    expect((await service.addEntry({ ...input, amountInMain: 98000 })).amountInMain).toBe(98000)
  })

  it.each([0, -100, 10.5, NaN])('rejects an amount of %d', async (amount) => {
    await expect(service.addEntry({ type: 'spending', amount })).rejects.toMatchObject({
      field: 'amount',
    })
    expect(await repository.list()).toEqual([])
  })

  it('rejects a currency that does not exist', async () => {
    const input = { type: 'spending', amount: 100, currency: 'ABC', amountInMain: 100 } as const
    await expect(service.addEntry(input)).rejects.toMatchObject({ field: 'currency' })
  })

  it('rejects a date that does not exist', async () => {
    const input = { type: 'spending', amount: 100, date: '2026-02-30' } as const
    await expect(service.addEntry(input)).rejects.toMatchObject({ field: 'date' })
  })
})

describe('changing an entry', () => {
  beforeEach(async () => {
    await service.addEntry({ type: 'spending', amount: 100, merchant: 'Subway', note: 'Lunch' })
    clock = '2026-12-21T09:00:00.000Z'
  })

  it('updates fields, clears the ones left out and keeps the creation time', async () => {
    const entry = await service.updateEntry('id-1', {
      type: 'spending',
      amount: 250,
      date: '2026-12-19',
      merchant: 'Subway',
    })
    expect(entry).toMatchObject({ amount: 250, amountInMain: 250, updatedAt: clock })
    expect(entry.createdAt).toBe('2026-12-19T10:00:00.000Z')
    expect(entry).not.toHaveProperty('note')
  })

  it('uses the new amount for totals when the currency is the main one', async () => {
    const entry = await service.updateEntry('id-1', {
      type: 'spending',
      amount: 250,
      currency: 'EGP',
      amountInMain: 100,
    })
    expect(entry.amountInMain).toBe(250)
  })

  it('stays deleted after an edit', async () => {
    const { deletedAt } = await service.deleteEntry('id-1')
    const entry = await service.updateEntry('id-1', { type: 'spending', amount: 250 })
    expect(entry.deletedAt).toBe(deletedAt)
  })

  it('is no longer refunded when it becomes income', async () => {
    await service.refundEntry('id-1')
    const entry = await service.updateEntry('id-1', { type: 'income', amount: 250 })
    expect(entry).not.toHaveProperty('refundedAt')
  })

  it('moves the update time forward even when the clock moved back', async () => {
    const before = (await service.deleteEntry('id-1')).updatedAt
    clock = '2026-12-20T09:00:00.000Z'
    expect((await service.restoreEntry('id-1')).updatedAt > before).toBe(true)
  })

  it('stays refunded after an edit', async () => {
    const { refundedAt } = await service.refundEntry('id-1')
    const entry = await service.updateEntry('id-1', { type: 'spending', amount: 250 })
    expect(entry.refundedAt).toBe(refundedAt)
  })

  it('can undo a delete', async () => {
    expect((await service.deleteEntry('id-1')).deletedAt).toBe(clock)
    expect(await repository.list()).toHaveLength(1)
    expect(await service.restoreEntry('id-1')).not.toHaveProperty('deletedAt')
  })

  it('can refund spending and undo it', async () => {
    expect((await service.refundEntry('id-1')).refundedAt).toBe(clock)
    expect(await service.undoRefund('id-1')).not.toHaveProperty('refundedAt')
  })

  it('cannot refund income', async () => {
    const { id } = await service.addEntry({ type: 'income', amount: 100 })
    await expect(service.refundEntry(id)).rejects.toThrow('Only spending')
  })

  it('repeats an entry with a new ID and today’s date', async () => {
    await service.refundEntry('id-1')
    const copy = await service.repeatEntry('id-1')
    expect(copy).toMatchObject({ id: 'id-2', date: '2026-12-21', merchant: 'Subway', amount: 100 })
    expect(copy).not.toHaveProperty('refundedAt')
  })

  it('repeats every field the user filled in', async () => {
    const input = {
      type: 'spending',
      amount: 2000,
      currency: 'USD',
      amountInMain: 98000,
      categoryId: 'subscriptions',
      merchant: 'Claude',
      via: 'App Store',
      paymentMethodId: 'card',
      note: 'Monthly',
    } as const
    const { id } = await service.addEntry(input)
    expect(await service.repeatEntry(id)).toMatchObject({ ...input, date: '2026-12-21' })
  })

  it('fails for an entry that does not exist', async () => {
    await expect(service.deleteEntry('missing')).rejects.toThrow('not found')
  })
})

describe('overlapping actions', () => {
  const edit = () => service.updateEntry('id-1', { type: 'spending', amount: 250 })
  const remove = () => service.deleteEntry('id-1')
  const refund = () => service.refundEntry('id-1')

  beforeEach(async () => {
    await service.addEntry({ type: 'spending', amount: 100 })
  })

  it.each([
    ['edit then delete', [edit, remove], { amount: 250, deletedAt: expect.any(String) }],
    ['delete then edit', [remove, edit], { amount: 250, deletedAt: expect.any(String) }],
    ['edit then refund', [edit, refund], { amount: 250, refundedAt: expect.any(String) }],
    [
      'refund then delete',
      [refund, remove],
      { refundedAt: expect.any(String), deletedAt: expect.any(String) },
    ],
  ])('keeps both: %s', async (_, actions, expected) => {
    await Promise.all(actions.map((action) => action()))
    expect(await repository.get('id-1')).toMatchObject(expected)
  })
})
