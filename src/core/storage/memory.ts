import type { Entry } from '../domain/entry'
import { DEFAULT_SETTINGS, type Settings } from '../domain/settings'
import type { DataStorage, EntryRepository, SettingsRepository, Unsubscribe } from './repository'

/** Keeps everything in memory. Used by tests. */
export function createMemoryStorage(
  initialEntries: Entry[] = [],
  initialSettings: Settings = DEFAULT_SETTINGS,
): DataStorage {
  const entries = createValue(initialEntries)
  const settings = createValue(initialSettings)
  return {
    entries: createEntries(entries),
    settings: createSettings(settings),
    update: async (change) => {
      const changed = change({ entries: entries.read(), settings: settings.read() })
      settings.write(changed.settings)
      entries.write(replaceById(entries.read(), changed.entries))
    },
  }
}

function createEntries(entries: StoredValue<Entry[]>): EntryRepository {
  const find = (id: string) => entries.read().find((entry) => entry.id === id)
  return {
    get: async (id) => find(id),
    list: async () => entries.read(),
    save: async (changed) => entries.write(replaceById(entries.read(), changed)),
    update: async (id, change) => {
      const changed = change(find(id))
      entries.write(replaceById(entries.read(), [changed]))
      return changed
    },
    watch: entries.watch,
  }
}

function createSettings(settings: StoredValue<Settings>): SettingsRepository {
  return {
    get: async () => settings.read(),
    update: async (change) => settings.write(change(settings.read())),
    watch: settings.watch,
  }
}

function replaceById(entries: Entry[], changed: Entry[]): Entry[] {
  const byId = new Map([...entries, ...changed].map((entry) => [entry.id, entry]))
  return [...byId.values()]
}

type StoredValue<Value> = ReturnType<typeof createValue<Value>>

/** Reading and writing never wait, so nothing can happen in between. */
function createValue<Value>(initial: Value) {
  let value = initial
  const active = new Set<() => void>()
  return {
    read: () => value,
    write: (changed: Value) => {
      value = changed
      active.forEach((emit) => emit())
    },
    watch: (onChange: (value: Value) => void): Unsubscribe => {
      const emit = () => onChange(value)
      active.add(emit)
      // The first value arrives later, as it does with real storage.
      void Promise.resolve().then(() => {
        if (active.has(emit)) emit()
      })
      return () => active.delete(emit)
    },
  }
}
