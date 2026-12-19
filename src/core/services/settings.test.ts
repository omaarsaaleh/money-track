import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../domain/settings'
import { createMemoryStorage } from '../storage/memory'
import type { DataStorage, EntryRepository, SettingsRepository } from '../storage/repository'
import { anEntry } from '../testing'
import { createSettingsService, InvalidSettingError, type SettingsService } from './settings'

const now = '2026-12-19T10:00:00.000Z'
let entries: EntryRepository
let settings: SettingsRepository
let update: DataStorage['update']
let service: SettingsService

beforeEach(() => {
  let count = 0
  ;({ entries, settings, update } = createMemoryStorage())
  service = createSettingsService({
    entries,
    settings,
    update,
    newId: () => `id-${++count}`,
    now: () => new Date(now),
  })
})

async function expectRejected(action: () => Promise<void>, message: string) {
  const before = await settings.get()
  const error = await action().catch((reason: unknown) => reason)
  expect(error).toBeInstanceOf(InvalidSettingError)
  expect(String(error)).toContain(message)
  expect(await settings.get()).toEqual(before)
}

const categoriesNamed = async (name: string) =>
  (await settings.get()).categories.filter((category) => category.name === name)

describe('main currency', () => {
  it('can change while there are no entries', async () => {
    await service.setMainCurrency('KWD')
    expect(await settings.get()).toEqual({
      ...DEFAULT_SETTINGS,
      mainCurrency: 'KWD',
      updatedAt: now,
    })
  })

  it('is locked once an entry exists, even a deleted one', async () => {
    await entries.save([anEntry({ deletedAt: now })])
    await expectRejected(() => service.setMainCurrency('USD'), 'cannot change')
  })

  it('accepts the current currency when locked', async () => {
    await entries.save([anEntry()])
    await service.setMainCurrency('EGP')
    expect((await settings.get()).mainCurrency).toBe('EGP')
  })

  it.each(['', 'egp', 'ABC', 'dollars'])('rejects "%s"', async (currency) => {
    await expectRejected(() => service.setMainCurrency(currency), 'not a known currency')
  })
})

describe('month start', () => {
  it.each([1, 31])('can be day %i', async (day) => {
    await service.setMonthStartDay(day)
    expect((await settings.get()).monthStartDay).toBe(day)
  })

  it.each([0, 32, 1.5, NaN])('rejects %d', async (day) => {
    await expectRejected(() => service.setMonthStartDay(day), 'from 1 to 31')
  })
})

describe('categories', () => {
  it('adds one with a trimmed name', async () => {
    await service.addCategory('spending', ' Pets ')
    expect((await settings.get()).categories.at(-1)).toEqual({
      id: 'id-1',
      type: 'spending',
      name: 'Pets',
      hidden: false,
    })
  })

  it('rejects a blank or repeated name', async () => {
    await expectRejected(() => service.addCategory('spending', '  '), 'Enter a name')
    await expectRejected(() => service.addCategory('spending', ' food '), 'Food already exists')
    await expectRejected(
      () => service.updateCategory('food', { name: 'BILLS' }),
      'Bills already exists',
    )
  })

  it('says when the repeated name is hidden', async () => {
    await service.updateCategory('food', { hidden: true })
    await expectRejected(() => service.addCategory('spending', 'Food'), 'hidden')
  })

  it('allows the same name for spending and income', async () => {
    await service.addCategory('income', 'Food')
    expect(await categoriesNamed('Food')).toHaveLength(2)
  })

  it('can change only the case of a name', async () => {
    await service.updateCategory('food', { name: 'FOOD' })
    expect(await categoriesNamed('FOOD')).toMatchObject([{ id: 'food', type: 'spending' }])
  })

  it('hides and shows one without removing it', async () => {
    await service.updateCategory('food', { hidden: true })
    expect(await categoriesNamed('Food')).toMatchObject([{ hidden: true }])
    await service.updateCategory('food', { hidden: false })
    expect((await settings.get()).categories).toEqual(DEFAULT_SETTINGS.categories)
  })

  it('rejects one that does not exist', async () => {
    await expectRejected(
      () => service.updateCategory('missing', { name: 'New' }),
      'no longer exists',
    )
    await expectRejected(
      () => service.updateCategory('missing', { hidden: true }),
      'no longer exists',
    )
  })
})

describe('deleting a category', () => {
  it('marks it deleted and leaves its entries uncategorized', async () => {
    await entries.save([
      anEntry({ id: 'a', categoryId: 'food', updatedAt: '2026-12-01T00:00:00.000Z' }),
      anEntry({ id: 'b', categoryId: 'food', deletedAt: '2026-12-19T09:00:00.000Z' }),
      anEntry({ id: 'c', categoryId: 'transport' }),
    ])
    await service.deleteCategory('food')

    const stored = await settings.get()
    expect(stored.categories.find(({ id }) => id === 'food')).toMatchObject({ deletedAt: now })
    expect(stored.updatedAt).toBe(now)
    const after = await entries.list()
    expect(after.map(({ id, categoryId }) => [id, categoryId])).toEqual([
      ['a', undefined],
      ['b', undefined],
      ['c', 'transport'],
    ])
    expect(after.find(({ id }) => id === 'a')?.updatedAt).toBe(now)
  })

  it('frees the name, and cannot be edited or deleted again', async () => {
    await service.deleteCategory('food')
    await service.addCategory('spending', 'Food')
    expect(await categoriesNamed('Food')).toHaveLength(2)

    await expectRejected(() => service.updateCategory('food', { hidden: true }), 'no longer exists')
    await expectRejected(() => service.deleteCategory('food'), 'no longer exists')
  })
})

describe('payment methods', () => {
  it('can be added, renamed and hidden', async () => {
    await service.addPaymentMethod('Wallet')
    await service.updatePaymentMethod('id-1', { name: 'Phone wallet' })
    await service.updatePaymentMethod('id-1', { hidden: true })
    expect((await settings.get()).paymentMethods.at(-1)).toEqual({
      id: 'id-1',
      name: 'Phone wallet',
      hidden: true,
    })
  })

  it('rejects a blank or repeated name', async () => {
    await expectRejected(() => service.addPaymentMethod(''), 'Enter a name')
    await expectRejected(() => service.addPaymentMethod('CASH'), 'Cash already exists')
    await expectRejected(
      () => service.updatePaymentMethod('card', { name: 'Cash' }),
      'Cash already exists',
    )
  })
})

it('records an export without counting it as a settings change', async () => {
  const exportedAt = '2026-12-19T09:58:00.000Z'
  await service.markExported(exportedAt)
  expect(await settings.get()).toEqual({ ...DEFAULT_SETTINGS, lastExportAt: exportedAt })
})

it('keeps every change when several overlap', async () => {
  await Promise.all([
    service.markExported(now),
    service.updateCategory('food', { hidden: true }),
    service.updateCategory('fun', { hidden: true }),
    service.addPaymentMethod('Wallet'),
  ])
  const { categories, paymentMethods, lastExportAt } = await settings.get()
  expect(categories.filter(({ hidden }) => hidden).map(({ id }) => id)).toEqual(['food', 'fun'])
  expect(paymentMethods.at(-1)?.name).toBe('Wallet')
  expect(lastExportAt).toBe(now)
})

it('rejects the second of two overlapping adds with the same name', async () => {
  const adds = [service.addCategory('spending', 'Pets'), service.addCategory('spending', 'pets')]
  const results = await Promise.allSettled(adds)
  expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
})

it('moves the update time forward even when the clock moved back', async () => {
  const later = '2026-12-20T10:00:00.000Z'
  await settings.update((stored) => ({ ...stored, updatedAt: later }))
  await service.setMonthStartDay(25)
  expect((await settings.get()).updatedAt > later).toBe(true)
})

it('saves a new name and its visibility together, or neither', async () => {
  await service.updateCategory('food', { name: 'Eating out', hidden: true })
  const find = async () => (await settings.get()).categories.find(({ id }) => id === 'food')
  expect(await find()).toMatchObject({ name: 'Eating out', hidden: true })

  await expect(service.updateCategory('food', { name: 'Bills', hidden: false })).rejects.toThrow()
  expect(await find()).toMatchObject({ name: 'Eating out', hidden: true })
})

it('can hide an item whose name is also used by another', async () => {
  // Only an import can bring this in.
  await settings.update((stored) => ({
    ...stored,
    paymentMethods: ['a', 'b'].map((id) => ({ id, name: 'Card', hidden: false })),
  }))
  await service.updatePaymentMethod('b', { name: 'Card', hidden: true })
  expect((await settings.get()).paymentMethods[1]).toMatchObject({ name: 'Card', hidden: true })
})
