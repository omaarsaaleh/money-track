import type { Entry } from '../domain/entry'
import type { EntryRepository } from './repository'

/** Keeps entries in memory. Used by tests. */
export function createMemoryRepository(initial: Entry[] = []): EntryRepository {
  const entries = new Map(initial.map((entry) => [entry.id, entry]))
  return {
    get: async (id) => entries.get(id),
    list: async () => [...entries.values()],
    save: async (changed) => {
      for (const entry of changed) entries.set(entry.id, entry)
    },
  }
}
