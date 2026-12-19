import { clearDeletedCategories } from '../domain/categories'
import type { Entry } from '../domain/entry'
import type { Settings } from '../domain/settings'
import type { DataStorage, StoredChanges, StoredData } from '../storage/repository'
import { areEntries, isRecord, isSettings } from './backup-checks'

const VERSION = 1

export type Backup = StoredData & { version: typeof VERSION; exportedAt: string }

export class InvalidBackupError extends Error {
  override name = 'InvalidBackupError'
}

export async function exportData(
  storage: Pick<DataStorage, 'entries' | 'settings'>,
  now: Date,
): Promise<string> {
  const backup: Backup = {
    version: VERSION,
    exportedAt: now.toISOString(),
    entries: await storage.entries.list(),
    settings: await storage.settings.get(),
  }
  return JSON.stringify(backup, null, 2)
}

/** What an import changed, counting entries the way the owner sees them. */
export type ImportResult = {
  /** Entries that were not visible before, and are now. */
  added: number
  updated: number
  /** Entries that were visible before, and were deleted more recently in the file. */
  removed: number
  settingsChanged: boolean
}

/** Merges a backup into the stored data. An invalid file changes nothing. */
export async function importData(storage: DataStorage, text: string): Promise<ImportResult> {
  const backup = parseBackup(text)
  let result: ImportResult = { added: 0, updated: 0, removed: 0, settingsChanged: false }
  await storage.update((stored) => {
    const changes = merge(stored, backup)
    result = compare(stored, changes)
    return changes
  })
  return result
}

/**
 * When both sides have an entry, the most recently updated one is kept.
 * No entry keeps a category that either side has deleted.
 */
function merge(stored: StoredData, backup: StoredData): StoredChanges {
  if (stored.entries.length > 0) checkSameCurrency(backup.settings, stored.settings)

  const settings = mergeSettings(stored, backup.settings)
  const storedById = new Map(stored.entries.map((entry) => [entry.id, entry]))
  const incoming = backup.entries.filter(({ id, updatedAt }) => {
    const existing = storedById.get(id)
    return existing === undefined || updatedAt > existing.updatedAt
  })
  const incomingIds = new Set(incoming.map(({ id }) => id))
  const kept = stored.entries.filter(({ id }) => !incomingIds.has(id))
  const cleared = clearDeletedCategories(kept, settings.categories).filter(
    (entry, index) => entry !== kept[index],
  )
  return {
    entries: [...clearDeletedCategories(incoming, settings.categories), ...cleared],
    settings,
  }
}

function compare(stored: StoredData, changes: StoredChanges): ImportResult {
  const visibleBefore = new Set(stored.entries.filter(isVisible).map(({ id }) => id))
  const visible = changes.entries.filter(isVisible)
  const hidden = changes.entries.filter((entry) => !isVisible(entry))
  const updated = visible.filter(({ id }) => visibleBefore.has(id)).length
  return {
    added: visible.length - updated,
    updated,
    removed: hidden.filter(({ id }) => visibleBefore.has(id)).length,
    settingsChanged: settingValues(stored.settings) !== settingValues(changes.settings),
  }
}

function isVisible(entry: Entry): boolean {
  return entry.deletedAt === undefined
}

/** Everything the owner can set, as text to compare. Timestamps are left out. */
function settingValues(settings: Settings): string {
  const { mainCurrency, monthStartDay, categories, paymentMethods } = settings
  return JSON.stringify([
    mainCurrency,
    monthStartDay,
    categories.map(({ id, type, name, hidden, deletedAt }) => [id, type, name, hidden, deletedAt]),
    paymentMethods.map(({ id, name, hidden }) => [id, name, hidden]),
  ])
}

function parseBackup(text: string): StoredData {
  const data = parseJson(text)
  if (!isRecord(data) || !Array.isArray(data.entries)) {
    throw new InvalidBackupError('This file is not a money-track backup')
  }
  if (data.version !== VERSION) {
    throw new InvalidBackupError('This backup was made by a different version of the app')
  }
  const settings: unknown = data.settings
  const entries: unknown = data.entries
  if (!isSettings(settings) || !areEntries(entries, settings.mainCurrency)) {
    throw new InvalidBackupError('This backup is damaged')
  }
  return { entries, settings }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new InvalidBackupError('This file is not a money-track backup')
  }
}

function checkSameCurrency(incoming: Settings, stored: Settings): void {
  if (incoming.mainCurrency !== stored.mainCurrency) {
    throw new InvalidBackupError(
      `This backup uses ${incoming.mainCurrency}, but your entries here use ${stored.mainCurrency}`,
    )
  }
}

/**
 * The newest settings win, but items that only one side has are always kept.
 * On a device without entries the file wins. A setting changed there before restoring
 * must not bring back the default category names.
 */
function mergeSettings({ entries, settings: stored }: StoredData, incoming: Settings): Settings {
  const incomingIsNewer = incoming.updatedAt > stored.updatedAt
  const [winner, other] =
    incomingIsNewer || entries.length === 0 ? [incoming, stored] : [stored, incoming]
  const merged: Settings = {
    mainCurrency: winner.mainCurrency,
    monthStartDay: winner.monthStartDay,
    categories: mergeItems(winner.categories, other.categories),
    paymentMethods: mergeItems(winner.paymentMethods, other.paymentMethods),
    updatedAt: incomingIsNewer ? incoming.updatedAt : stored.updatedAt,
  }
  // The last export is about this device, so it never comes from the file.
  if (stored.lastExportAt !== undefined) merged.lastExportAt = stored.lastExportAt
  return merged
}

/** A delete on either side is kept, so a deleted item never comes back. */
function mergeItems<T extends { id: string; deletedAt?: string }>(winner: T[], other: T[]): T[] {
  const otherById = new Map(other.map((item) => [item.id, item]))
  const ids = new Set(winner.map(({ id }) => id))
  const kept = winner.map((item) => {
    const deletedAt = item.deletedAt ?? otherById.get(item.id)?.deletedAt
    return deletedAt === undefined ? item : { ...item, deletedAt }
  })
  return [...kept, ...other.filter(({ id }) => !ids.has(id))]
}
