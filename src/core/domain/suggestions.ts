import type { Entry, EntryType } from './entry'
import { filterEntries } from './filters'
import { toNameKey } from './names'

/** Names used before, most recent first. Keeps the latest spelling of each. */
export function namesUsed(entries: Entry[], field: 'merchant' | 'via', type: EntryType): string[] {
  const names = new Map<string, string>()
  for (const entry of filterEntries(entries, { type })) {
    const name = entry[field]
    if (name !== undefined && !names.has(toNameKey(name))) names.set(toNameKey(name), name)
  }
  return [...names.values()]
}

/** The latest entry for a merchant, used to fill in its category and via. */
export function lastEntryFor(
  entries: Entry[],
  merchant: string,
  type: EntryType,
): Entry | undefined {
  return filterEntries(entries, { type, merchant })[0]
}
