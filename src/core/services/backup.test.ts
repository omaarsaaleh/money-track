import { describe, expect, it } from 'vitest'
import type { Entry } from '../domain/entry'
import { DEFAULT_SETTINGS, type Category, type Settings } from '../domain/settings'
import { createMemoryStorage } from '../storage/memory'
import type { DataStorage } from '../storage/repository'
import { anEntry } from '../testing'
import { exportData, importData, InvalidBackupError } from './backup'

const now = new Date('2026-12-19T10:00:00.000Z')
const older = '2026-12-01T10:00:00.000Z'
const newer = '2026-12-10T10:00:00.000Z'

const someSettings = (fields: Partial<Settings> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  ...fields,
})

const aStorage = (entries?: Entry[], settings?: Settings) => createMemoryStorage(entries, settings)

const aCategory = (id: string, name: string): Category => ({
  id,
  type: 'spending',
  name,
  hidden: false,
})

const aBackup = (entries: unknown[], settings: unknown = DEFAULT_SETTINGS) =>
  JSON.stringify({ version: 1, exportedAt: now.toISOString(), entries, settings })

const nothingChanged = { added: 0, updated: 0, removed: 0, settingsChanged: false }

const contentsOf = async (storage: DataStorage) => ({
  entries: await storage.entries.list(),
  settings: await storage.settings.get(),
})

describe('entries in a backup', () => {
  it('come back exactly the same, with the settings', async () => {
    const entries = [
      anEntry({ id: 'a', merchant: 'Subway', via: 'Talabat', note: 'شاورما 🥙' }),
      anEntry({ id: 'b', currency: 'USD', amount: 2000, amountInMain: 98000 }),
      anEntry({ id: 'c', deletedAt: newer }),
      anEntry({ id: 'd', refundedAt: newer }),
    ]
    const settings = someSettings({
      monthStartDay: 25,
      categories: [...DEFAULT_SETTINGS.categories, aCategory('pets', 'Pets')],
      updatedAt: newer,
    })
    const text = await exportData(aStorage(entries, settings), now)
    const restored = aStorage()

    expect(await importData(restored, text)).toEqual({
      ...nothingChanged,
      added: 3,
      settingsChanged: true,
    })
    expect(await contentsOf(restored)).toEqual({ entries, settings })
  })

  it('replace only older versions on the device', async () => {
    const text = aBackup([
      anEntry({ id: 'a', note: 'from backup', updatedAt: older }),
      anEntry({ id: 'b', note: 'from backup', updatedAt: newer }),
      anEntry({ id: 'd', note: 'from backup' }),
    ])
    const storage = aStorage([
      anEntry({ id: 'a', note: 'on device', updatedAt: newer }),
      anEntry({ id: 'b', note: 'on device', updatedAt: older }),
      anEntry({ id: 'c', note: 'on device' }),
    ])

    expect(await importData(storage, text)).toEqual({
      ...nothingChanged,
      added: 1,
      updated: 1,
    })
    const notes = (await storage.entries.list()).map(({ id, note }) => [id, note])
    expect(notes).toEqual([
      ['a', 'on device'],
      ['b', 'from backup'],
      ['c', 'on device'],
      ['d', 'from backup'],
    ])
  })

  it('are removed here when deleted more recently in the file', async () => {
    const deleted = { deletedAt: newer, updatedAt: newer }
    const text = aBackup([
      anEntry({ id: 'a', ...deleted }),
      anEntry({ id: 'b', ...deleted }),
      anEntry({ id: 'c', updatedAt: newer }),
    ])
    const storage = aStorage([
      anEntry({ id: 'b', updatedAt: older }),
      anEntry({ id: 'c', updatedAt: older }),
    ])
    expect(await importData(storage, text)).toEqual({
      ...nothingChanged,
      updated: 1,
      removed: 1,
    })
    expect((await storage.entries.get('a'))?.deletedAt).toBe(newer)
    expect((await storage.entries.get('b'))?.deletedAt).toBe(newer)
  })

  it('count as added when they were deleted here and are newer in the file', async () => {
    const storage = aStorage([anEntry({ deletedAt: older, updatedAt: older })])
    const text = aBackup([anEntry({ updatedAt: newer })])
    expect(await importData(storage, text)).toEqual({ ...nothingChanged, added: 1 })
  })

  it('do not overwrite an edit made while the import runs', async () => {
    const storage = aStorage([anEntry({ note: 'old', updatedAt: older })])
    const edited = anEntry({ note: 'new edit', updatedAt: now.toISOString() })
    const text = aBackup([anEntry({ note: 'from backup', updatedAt: newer })])
    await Promise.all([importData(storage, text), storage.entries.update('entry-1', () => edited)])
    expect(await storage.entries.list()).toEqual([edited])
  })

  it('change nothing when imported twice', async () => {
    const text = aBackup([anEntry()], someSettings({ updatedAt: newer }))
    const storage = aStorage()
    await importData(storage, text)
    const before = await contentsOf(storage)

    expect(await importData(storage, text)).toEqual(nothingChanged)
    expect(await contentsOf(storage)).toEqual(before)
  })
})

describe('settings in a backup', () => {
  const onDevice = (updatedAt: string) =>
    someSettings({
      monthStartDay: 5,
      categories: [aCategory('food', 'Device food'), aCategory('pets', 'Pets')],
      paymentMethods: [{ id: 'wallet', name: 'Wallet', hidden: false }],
      updatedAt,
    })
  const inFile = (updatedAt: string) =>
    someSettings({
      monthStartDay: 25,
      categories: [aCategory('food', 'File food'), aCategory('books', 'Books')],
      paymentMethods: [{ id: 'cash', name: 'Cash', hidden: true }],
      updatedAt,
    })

  it.each([
    ['the month start', { monthStartDay: 25 }, true],
    ['a category name', { categories: [aCategory('food', 'File food')] }, true],
    ['a payment method', { paymentMethods: [{ id: 'cash', name: 'Cash', hidden: true }] }, true],
    ['only the time they were saved', {}, false],
  ])('report a change in %s', async (_, fields, settingsChanged) => {
    const device = onDevice(older)
    const storage = aStorage([anEntry()], device)
    const text = aBackup([], { ...device, ...fields, updatedAt: newer })
    expect(await importData(storage, text)).toEqual({ ...nothingChanged, settingsChanged })
  })

  it('win when newer, and keep what only the device has', async () => {
    const storage = aStorage([anEntry()], onDevice(older))
    await importData(storage, aBackup([], inFile(newer)))
    expect(await storage.settings.get()).toEqual({
      ...inFile(newer),
      categories: [...inFile(newer).categories, aCategory('pets', 'Pets')],
      paymentMethods: [...inFile(newer).paymentMethods, ...onDevice(older).paymentMethods],
    })
  })

  it('lose when older, but still add what only the file has', async () => {
    const storage = aStorage([anEntry()], onDevice(newer))
    await importData(storage, aBackup([], inFile(older)))
    expect(await storage.settings.get()).toEqual({
      ...onDevice(newer),
      categories: [...onDevice(newer).categories, aCategory('books', 'Books')],
      paymentMethods: [...onDevice(newer).paymentMethods, ...inFile(older).paymentMethods],
    })
  })

  it('win on a device without entries, even when older', async () => {
    const storage = aStorage([], onDevice(newer))
    await importData(storage, aBackup([anEntry()], inFile(older)))
    expect(await storage.settings.get()).toEqual({
      ...inFile(older),
      categories: [...inFile(older).categories, aCategory('pets', 'Pets')],
      paymentMethods: [...inFile(older).paymentMethods, ...onDevice(newer).paymentMethods],
      updatedAt: newer,
    })
  })

  it('never change the last export of the device', async () => {
    const text = aBackup([], someSettings({ lastExportAt: newer, updatedAt: newer }))
    const neverExported = aStorage()
    const exported = aStorage([], someSettings({ lastExportAt: older }))
    await importData(neverExported, text)
    await importData(exported, text)
    expect(await neverExported.settings.get()).not.toHaveProperty('lastExportAt')
    expect((await exported.settings.get()).lastExportAt).toBe(older)
  })

  it('can be imported again after a merge left two items with the same name', async () => {
    const storage = aStorage([], someSettings({ categories: [aCategory('a', 'Pets')] }))
    await importData(storage, aBackup([], someSettings({ categories: [aCategory('b', 'Pets')] })))
    const text = await exportData(storage, now)
    await expect(importData(aStorage(), text)).resolves.toMatchObject({ added: 0 })
  })
})

describe('deleted categories in a backup', () => {
  const food = aCategory('food', 'Food')
  const deletedFood = { ...food, deletedAt: newer }

  it('stay deleted when an older file still has them', async () => {
    const storage = aStorage(
      [anEntry()],
      someSettings({ categories: [deletedFood], updatedAt: newer }),
    )
    const file = aBackup(
      [anEntry({ id: 'old', categoryId: 'food', updatedAt: older })],
      someSettings({ categories: [food], updatedAt: older }),
    )
    await importData(storage, file)
    expect((await storage.settings.get()).categories).toEqual([deletedFood])
    expect(await storage.entries.get('old')).not.toHaveProperty('categoryId')
  })

  it('stay deleted when the newer settings have not seen the delete', async () => {
    const storage = aStorage(
      [anEntry()],
      someSettings({ categories: [deletedFood], updatedAt: older }),
    )
    await importData(storage, aBackup([], someSettings({ categories: [food], updatedAt: newer })))
    expect((await storage.settings.get()).categories).toEqual([deletedFood])
  })

  it('clear entries on the device when the file deleted the category', async () => {
    const storage = aStorage(
      [anEntry({ id: 'a', categoryId: 'food' }), anEntry({ id: 'b', categoryId: 'other' })],
      someSettings({ categories: [food], updatedAt: older }),
    )
    const result = await importData(
      storage,
      aBackup([], someSettings({ categories: [deletedFood], updatedAt: newer })),
    )
    expect(await storage.entries.get('a')).toEqual(anEntry({ id: 'a' }))
    expect((await storage.entries.get('b'))?.categoryId).toBe('other')
    expect(result).toMatchObject({ updated: 1, settingsChanged: true })
  })

  it('reject a deleted marker that is not a timestamp', async () => {
    const text = aBackup([], someSettings({ categories: [{ ...food, deletedAt: 'yesterday' }] }))
    await expect(importData(aStorage(), text)).rejects.toThrow(InvalidBackupError)
  })
})

describe('main currency of a backup', () => {
  const inDollars = someSettings({ mainCurrency: 'USD', updatedAt: older })
  const dollarEntry = anEntry({ id: 'usd', currency: 'USD' })

  it('must match when the device has entries, even deleted ones', async () => {
    const storage = aStorage([anEntry({ deletedAt: newer })])
    const before = await contentsOf(storage)
    const importing = importData(storage, aBackup([dollarEntry], inDollars))
    await expect(importing).rejects.toThrow(InvalidBackupError)
    await expect(importing).rejects.toThrow('uses USD')
    expect(await contentsOf(storage)).toEqual(before)
  })

  it('comes with its entries, even when the device settings are newer', async () => {
    const storage = aStorage([], someSettings({ monthStartDay: 25, updatedAt: newer }))
    await importData(storage, aBackup([dollarEntry], inDollars))
    expect(await storage.settings.get()).toMatchObject({ mainCurrency: 'USD' })
  })
})

describe('a file that cannot be used', () => {
  const food = aCategory('food', 'Food')
  const withSettings = (fields: object) => aBackup([anEntry()], { ...DEFAULT_SETTINGS, ...fields })

  it.each([
    ['text that is not JSON', 'hello'],
    ['another kind of file', '{"name":"other"}'],
    ['an unknown version', JSON.stringify({ version: 99, entries: [] })],
    ['a broken entry', aBackup([anEntry(), { id: 'x' }])],
    ['a wrong amount', aBackup([anEntry({ amount: 1.5 })])],
    ['an unknown entry currency', aBackup([anEntry({ currency: 'ABC' })])],
    ['two amounts in one currency', aBackup([anEntry({ amount: 100, amountInMain: 900 })])],
    ['a date that does not exist', aBackup([anEntry({ date: '2026-02-30' })])],
    ['a wrong refund time', aBackup([anEntry({ refundedAt: 'yesterday' })])],
    ['a wrong delete time', aBackup([anEntry({ deletedAt: 'yesterday' })])],
    ...['categoryId', 'merchant', 'via', 'paymentMethodId', 'note'].map((field) => [
      `a ${field} that is not text`,
      aBackup([{ ...anEntry(), [field]: 5 }]),
    ]),
    ['two entries with one ID', aBackup([anEntry(), anEntry()])],
    ['a timestamp in another format', aBackup([anEntry({ updatedAt: '2026-12-19' })])],
    ['no settings', JSON.stringify({ version: 1, entries: [anEntry()] })],
    ['an unknown main currency', withSettings({ mainCurrency: 'ABC' })],
    ['a wrong month start', withSettings({ monthStartDay: 32 })],
    ['a month start that is text', withSettings({ monthStartDay: '5' })],
    ['a missing category list', withSettings({ categories: undefined })],
    ['a category of another type', withSettings({ categories: [{ ...food, type: 'other' }] })],
    ['a category with a blank name', withSettings({ categories: [{ ...food, name: ' ' }] })],
    ['two categories with one ID', withSettings({ categories: [food, food] })],
    ['a broken payment method', withSettings({ paymentMethods: [{ id: 'x', name: 'X' }] })],
    ['a wrong settings time', withSettings({ updatedAt: 'yesterday' })],
  ])('is rejected for %s and changes nothing', async (_, text) => {
    const storage = aStorage()
    await expect(importData(storage, text)).rejects.toThrow(InvalidBackupError)
    expect(await contentsOf(storage)).toEqual({ entries: [], settings: DEFAULT_SETTINGS })
  })
})
