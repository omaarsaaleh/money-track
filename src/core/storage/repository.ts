import type { Entry } from '../domain/entry'

/** What any storage must be able to do, on the device or in the cloud. */
export interface EntryRepository {
  get(id: string): Promise<Entry | undefined>
  /** Every entry, including deleted ones. */
  list(): Promise<Entry[]>
  /** Adds entries, or replaces those with the same ID. Saves all of them or none. */
  save(entries: Entry[]): Promise<void>
}
