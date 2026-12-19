import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryRepository } from '../storage/memory'
import type { EntryRepository } from '../storage/repository'
import { createEntryService, type EntryService } from './entries'

let repository: EntryRepository
let service: EntryService
let clock: string

beforeEach(() => {
  let count = 0
  clock = '2026-12-19T10:00:00.000Z'
  repository = createMemoryRepository()
  service = createEntryService({
    repository,
    mainCurrency: 'EGP',
    newId: () => `id-${++count}`,
    now: () => new Date(clock),
    today: () => clock.slice(0, 10),
  })
})

describe('addEntry', () => {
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

  it('fails for an entry that does not exist', async () => {
    await expect(service.deleteEntry('missing')).rejects.toThrow('not found')
  })
})
