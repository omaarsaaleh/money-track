import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '../domain/settings'
import { anEntry } from '../testing'
import type { DataStorage, EntryRepository, SettingsRepository } from './repository'

const failOnError = (error: unknown) => {
  throw error
}

/** The tests every storage must pass. `create` returns a new, empty storage. */
export function testStorage(create: () => DataStorage) {
  let storage: DataStorage
  let entries: EntryRepository
  let settings: SettingsRepository

  beforeEach(() => {
    storage = create()
    entries = storage.entries
    settings = storage.settings
  })

  describe('entries', () => {
    it('starts empty', async () => {
      expect(await entries.list()).toEqual([])
      expect(await entries.get('missing')).toBeUndefined()
    })

    it('saves entries and lists deleted ones too', async () => {
      const a = anEntry({ id: 'a', merchant: 'Subway', via: 'Talabat' })
      const b = anEntry({ id: 'b', deletedAt: '2026-12-19T12:00:00.000Z' })
      await entries.save([a, b])
      expect(await entries.list()).toEqual([a, b])
      expect(await entries.get('a')).toEqual(a)
    })

    it('replaces the whole entry when the ID exists', async () => {
      await entries.save([anEntry({ id: 'a', note: 'Lunch' })])
      await entries.save([anEntry({ id: 'a', amount: 500 })])
      expect(await entries.list()).toEqual([anEntry({ id: 'a', amount: 500 })])
    })

    it('updates one entry and returns it', async () => {
      await entries.save([anEntry({ id: 'a' }), anEntry({ id: 'b' })])
      const changed = await entries.update('a', (stored) => anEntry({ ...stored, note: 'Lunch' }))
      expect(changed).toEqual(anEntry({ id: 'a', note: 'Lunch' }))
      expect(await entries.list()).toEqual([changed, anEntry({ id: 'b' })])
    })

    it('gives every overlapping update the result of the one before', async () => {
      await entries.save([anEntry({ id: 'a', note: '' })])
      const append = (text: string) =>
        entries.update('a', (stored) => anEntry({ ...stored, note: `${stored?.note}${text}` }))
      await Promise.all([append('1'), append('2'), append('3')])
      expect((await entries.get('a'))?.note).toBe('123')
    })

    it('changes nothing when an update throws, and passes the error on', async () => {
      const error = new TypeError('Not allowed')
      const update = entries.update('missing', (stored) => {
        expect(stored).toBeUndefined()
        throw error
      })
      await expect(update).rejects.toBe(error)
      expect(await entries.list()).toEqual([])
    })

    it('tells watchers the entries now and after each change', async () => {
      const onChange = vi.fn()
      const stop = entries.watch(onChange, failOnError)
      await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith([]))

      await entries.save([anEntry({ id: 'a' })])
      await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith([anEntry({ id: 'a' })]))

      await entries.save([anEntry({ id: 'a', amount: 500 })])
      await vi.waitFor(() =>
        expect(onChange).toHaveBeenLastCalledWith([anEntry({ id: 'a', amount: 500 })]),
      )
      stop()
    })

    it('stops telling a watcher that unsubscribed', async () => {
      const stopped = vi.fn()
      const active = vi.fn()
      const stop = entries.watch(stopped, failOnError)
      const stopActive = entries.watch(active, failOnError)
      await vi.waitFor(() => expect(stopped).toHaveBeenCalledOnce())

      stop()
      await entries.save([anEntry()])
      await vi.waitFor(() => expect(active).toHaveBeenLastCalledWith([anEntry()]))
      expect(stopped).toHaveBeenCalledOnce()
      stopActive()
    })

    it('says nothing when unsubscribed before the first value', async () => {
      const stopped = vi.fn()
      const active = vi.fn()
      entries.watch(stopped, failOnError)()
      const stopActive = entries.watch(active, failOnError)
      await vi.waitFor(() => expect(active).toHaveBeenCalled())
      expect(stopped).not.toHaveBeenCalled()
      stopActive()
    })
  })

  describe('settings', () => {
    const changed = { ...DEFAULT_SETTINGS, monthStartDay: 25 }

    it('gives the defaults until something is saved', async () => {
      expect(await settings.get()).toEqual(DEFAULT_SETTINGS)
      await settings.update(() => changed)
      expect(await settings.get()).toEqual(changed)
    })

    it('keeps every overlapping change', async () => {
      await Promise.all([
        settings.update((stored) => ({ ...stored, monthStartDay: 25 })),
        settings.update((stored) => ({ ...stored, mainCurrency: 'USD' })),
      ])
      expect(await settings.get()).toEqual({ ...changed, mainCurrency: 'USD' })
    })

    it('tells watchers the settings now and after a change, until they unsubscribe', async () => {
      const onChange = vi.fn()
      const stop = settings.watch(onChange, failOnError)
      await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith(DEFAULT_SETTINGS))
      await settings.update(() => changed)
      await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith(changed))

      stop()
      const calls = onChange.mock.calls.length
      const active = vi.fn()
      const stopActive = settings.watch(active, failOnError)
      await settings.update(() => DEFAULT_SETTINGS)
      await vi.waitFor(() => expect(active).toHaveBeenLastCalledWith(DEFAULT_SETTINGS))
      expect(onChange).toHaveBeenCalledTimes(calls)
      stopActive()
    })
  })

  describe('entries and settings together', () => {
    const settingsWithDay = (monthStartDay: number) => ({ ...DEFAULT_SETTINGS, monthStartDay })

    it('reads both and saves both', async () => {
      await entries.save([anEntry({ id: 'a' }), anEntry({ id: 'b' })])
      await storage.update((stored) => {
        expect(stored).toEqual({
          entries: [anEntry({ id: 'a' }), anEntry({ id: 'b' })],
          settings: DEFAULT_SETTINGS,
        })
        return { entries: [anEntry({ id: 'b', note: 'Lunch' })], settings: settingsWithDay(25) }
      })
      expect(await entries.list()).toEqual([
        anEntry({ id: 'a' }),
        anEntry({ id: 'b', note: 'Lunch' }),
      ])
      expect(await settings.get()).toEqual(settingsWithDay(25))
    })

    it('changes nothing when it throws', async () => {
      const error = new TypeError('Not allowed')
      const update = storage.update(() => {
        throw error
      })
      await expect(update).rejects.toBe(error)
      expect(await entries.list()).toEqual([])
      expect(await settings.get()).toEqual(DEFAULT_SETTINGS)
    })

    it('does not undo changes that overlap with it', async () => {
      await entries.save([anEntry({ id: 'a', note: '' })])
      const append = (text: string) =>
        entries.update('a', (stored) => anEntry({ ...stored, note: `${stored?.note}${text}` }))
      await Promise.all([
        append('1'),
        settings.update((stored) => ({ ...stored, monthStartDay: stored.monthStartDay + 1 })),
        storage.update((stored) => ({
          entries: stored.entries.map((entry) => ({ ...entry, note: `${entry.note}2` })),
          settings: settingsWithDay(stored.settings.monthStartDay + 1),
        })),
        append('3'),
        settings.update((stored) => ({ ...stored, monthStartDay: stored.monthStartDay + 1 })),
      ])
      expect((await entries.get('a'))?.note).toBe('123')
      expect((await settings.get()).monthStartDay).toBe(4)
    })
  })
}
