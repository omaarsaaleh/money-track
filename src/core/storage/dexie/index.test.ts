import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import type { Entry } from '../../domain/entry'
import { DEFAULT_SETTINGS } from '../../domain/settings'
import { anEntry } from '../../testing'
import { testStorage } from '../repository-contract'
import { createDexieStorage } from './index'

let count = 0
const newName = () => `test-${++count}`

describe('Dexie storage', () => {
  testStorage(() => createDexieStorage(newName()))

  it('saves all entries or none', async () => {
    const { entries } = createDexieStorage(newName())
    await entries.save([anEntry({ id: 'a', note: 'before' })])
    const withoutId = { ...anEntry(), id: undefined } as unknown as Entry

    const saving = entries.save([
      anEntry({ id: 'a', note: 'after' }),
      withoutId,
      anEntry({ id: 'b' }),
    ])
    await expect(saving).rejects.toThrow()
    expect(await entries.list()).toEqual([anEntry({ id: 'a', note: 'before' })])
  })

  it('saves entries and settings together or not at all', async () => {
    const storage = createDexieStorage(newName())
    const withoutId = { ...anEntry(), id: undefined } as unknown as Entry
    const update = storage.update(({ settings }) => ({
      entries: [anEntry({ id: 'a' }), withoutId],
      settings: { ...settings, monthStartDay: 25 },
    }))
    await expect(update).rejects.toThrow()
    expect(await storage.entries.list()).toEqual([])
    expect(await storage.settings.get()).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps the data when the same database is opened again', async () => {
    const name = newName()
    const settings = { ...DEFAULT_SETTINGS, monthStartDay: 25 }
    const first = createDexieStorage(name)
    await first.entries.save([anEntry()])
    await first.settings.update(() => settings)

    const second = createDexieStorage(name)
    expect(await second.entries.list()).toEqual([anEntry()])
    expect(await second.settings.get()).toEqual(settings)
  })

  it('reports a failed read to the watcher', async () => {
    const open = vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('Storage is blocked')
    })
    const onError = vi.fn()
    const stop = createDexieStorage(newName()).entries.watch(vi.fn(), onError)
    await vi.waitFor(() => expect(onError).toHaveBeenCalled())
    stop()
    open.mockRestore()
  })
})
