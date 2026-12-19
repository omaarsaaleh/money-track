import { Dexie, liveQuery, type Table } from 'dexie'
import type { Entry } from '../../domain/entry'
import { DEFAULT_SETTINGS, type Settings } from '../../domain/settings'
import type { DataStorage, EntryRepository, SettingsRepository, Unsubscribe } from '../repository'

type Database = Dexie & {
  entries: Table<Entry, string>
  settings: Table<Settings, string>
}

/** All settings are one record, stored under this key. */
const SETTINGS_KEY = 'settings'

/** Keeps the data on this device, in IndexedDB. */
export function createDexieStorage(name = 'money-track'): DataStorage {
  const db = new Dexie(name) as Database
  db.version(1).stores({ entries: 'id', settings: '' })
  return {
    entries: createEntries(db),
    settings: createSettings(db),
    update: async (change) => {
      await db.transaction('rw', db.entries, db.settings, async () => {
        const changed = change({
          entries: await db.entries.toArray(),
          settings: await readSettings(db),
        })
        await db.settings.put(changed.settings, SETTINGS_KEY)
        await db.entries.bulkPut(changed.entries)
      })
    },
  }
}

function createEntries(db: Database): EntryRepository {
  const list = async () => db.entries.toArray()
  return {
    get: async (id) => db.entries.get(id),
    list,
    save: async (entries) => {
      // Without the transaction, one bad entry would still leave the others saved.
      await db.transaction('rw', db.entries, () => db.entries.bulkPut(entries))
    },
    update: async (id, change) =>
      db.transaction('rw', db.entries, async () => {
        const changed = change(await db.entries.get(id))
        await db.entries.put(changed)
        return changed
      }),
    watch: (onChange, onError) => watchQuery(list, onChange, onError),
  }
}

function createSettings(db: Database): SettingsRepository {
  const get = () => readSettings(db)
  return {
    get,
    update: async (change) => {
      await db.transaction('rw', db.settings, async () => {
        await db.settings.put(change(await get()), SETTINGS_KEY)
      })
    },
    watch: (onChange, onError) => watchQuery(get, onChange, onError),
  }
}

async function readSettings(db: Database): Promise<Settings> {
  return (await db.settings.get(SETTINGS_KEY)) ?? DEFAULT_SETTINGS
}

function watchQuery<Value>(
  query: () => Promise<Value>,
  onChange: (value: Value) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  // Dexie drops some errors from live queries, such as a database that cannot be opened.
  // As a plain error, it reaches `onError` instead of leaving the screen waiting.
  const read = async () => {
    try {
      return await query()
    } catch (cause) {
      throw new Error('The saved data could not be read', { cause })
    }
  }
  const subscription = liveQuery(read).subscribe(onChange, onError)
  return () => subscription.unsubscribe()
}
