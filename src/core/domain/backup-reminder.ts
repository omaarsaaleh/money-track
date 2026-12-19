import type { Entry } from './entry'
import { daysBetween } from './month'

const REMIND_AFTER_DAYS = 30

/** True when there are unsaved changes and the last export, or the first entry, is old. */
export function isBackupDue(
  entries: Entry[],
  lastExportAt: string | undefined,
  today: string,
): boolean {
  const unsaved = entries.filter(
    (entry) => lastExportAt === undefined || entry.updatedAt > lastExportAt,
  )
  if (unsaved.length === 0) return false

  const since = lastExportAt ?? unsaved.map((entry) => entry.createdAt).reduce(earliest)
  return daysBetween(since.slice(0, 10), today) >= REMIND_AFTER_DAYS
}

function earliest(a: string, b: string): string {
  return a < b ? a : b
}
