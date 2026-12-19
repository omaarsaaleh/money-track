import type { Entry } from '../domain/entry'
import type { Settings } from '../domain/settings'

/** Stops watching when called. */
export type Unsubscribe = () => void

/**
 * What any storage must be able to do, on the device or in the cloud.
 *
 * Each `update` reads and writes in one step, so actions that overlap never undo each other.
 * The `change` function must not wait for anything. When it throws, nothing is saved.
 */
export interface DataStorage {
  entries: EntryRepository
  settings: SettingsRepository
  /** Changes entries and settings together. Saves everything or nothing. */
  update(change: (stored: StoredData) => StoredChanges): Promise<void>
}

export type StoredData = { entries: Entry[]; settings: Settings }

/** `entries` holds only the entries to add or replace. */
export type StoredChanges = { entries: Entry[]; settings: Settings }

export interface EntryRepository {
  get(id: string): Promise<Entry | undefined>
  /** Every entry, including deleted ones. */
  list(): Promise<Entry[]>
  /** Adds entries, or replaces those with the same ID. Saves all of them or none. */
  save(entries: Entry[]): Promise<void>
  /** Saves what `change` makes of the stored entry, and returns it. */
  update(id: string, change: (stored: Entry | undefined) => Entry): Promise<Entry>
  /** Calls `onChange` with every entry now and after each change. */
  watch(onChange: (entries: Entry[]) => void, onError: (error: unknown) => void): Unsubscribe
}

export interface SettingsRepository {
  /** The saved settings, or the defaults when nothing is saved. */
  get(): Promise<Settings>
  /** Saves what `change` makes of the stored settings. */
  update(change: (stored: Settings) => Settings): Promise<void>
  /** Calls `onChange` with the settings now and after each change. */
  watch(onChange: (settings: Settings) => void, onError: (error: unknown) => void): Unsubscribe
}
