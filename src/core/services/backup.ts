import type { Entry } from '../domain/entry'
import { isValidDate } from '../domain/month'
import type { EntryRepository } from '../storage/repository'

const VERSION = 1

export type Backup = { version: typeof VERSION; exportedAt: string; entries: Entry[] }

export class InvalidBackupError extends Error {
  override name = 'InvalidBackupError'
}

export async function exportData(repository: EntryRepository, now: Date): Promise<string> {
  const entries = await repository.list()
  const backup: Backup = { version: VERSION, exportedAt: now.toISOString(), entries }
  return JSON.stringify(backup, null, 2)
}

/**
 * Merges a backup into the stored entries and returns how many were written.
 * When both sides have an entry, the most recently updated one is kept.
 * An invalid file changes nothing.
 */
export async function importData(repository: EntryRepository, text: string): Promise<number> {
  const incoming = parseBackup(text)
  const stored = new Map((await repository.list()).map((entry) => [entry.id, entry]))
  const changed = incoming.filter((entry) => {
    const existing = stored.get(entry.id)
    return existing === undefined || entry.updatedAt > existing.updatedAt
  })
  await repository.save(changed)
  return changed.length
}

function parseBackup(text: string): Entry[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new InvalidBackupError('This file is not a money-track backup')
  }
  if (!isRecord(data) || !Array.isArray(data.entries)) {
    throw new InvalidBackupError('This file is not a money-track backup')
  }
  if (data.version !== VERSION) {
    throw new InvalidBackupError('This backup was made by a different version of the app')
  }
  const entries: unknown[] = data.entries
  if (!entries.every(isEntry)) throw new InvalidBackupError('This backup is damaged')
  return entries
}

const OPTIONAL_TEXT = ['categoryId', 'merchant', 'via', 'paymentMethodId', 'note']
const OPTIONAL_TIMES = ['refundedAt', 'deletedAt']

function isEntry(value: unknown): value is Entry {
  if (!isRecord(value)) return false
  return (
    isText(value.id) &&
    (value.type === 'spending' || value.type === 'income') &&
    isAmount(value.amount) &&
    isText(value.currency) &&
    isAmount(value.amountInMain) &&
    isText(value.date) &&
    isValidDate(value.date) &&
    isTimestamp(value.createdAt) &&
    isTimestamp(value.updatedAt) &&
    OPTIONAL_TEXT.every((key) => value[key] === undefined || isText(value[key])) &&
    OPTIONAL_TIMES.every((key) => value[key] === undefined || isTimestamp(value[key]))
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

function isAmount(value: unknown): boolean {
  return Number.isSafeInteger(value) && Number(value) > 0
}

function isTimestamp(value: unknown): boolean {
  return isText(value) && !Number.isNaN(Date.parse(value))
}
