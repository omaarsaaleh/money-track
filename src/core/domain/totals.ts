import { countsTowardTotals, type Entry, type EntryType } from './entry'
import { toNameKey } from './names'

export type Summary = { spent: number; income: number; left: number }

export type GroupKey = 'categoryId' | 'merchant' | 'via' | 'paymentMethodId'

/** `key` is null for entries where the field is empty. */
export type GroupTotal = { key: string | null; total: number }

export function summarize(entries: Entry[]): Summary {
  const spent = totalOf(entries, 'spending')
  const income = totalOf(entries, 'income')
  return { spent, income, left: income - spent }
}

/**
 * Totals for one type, grouped by a field, largest first.
 * "Subway" and "subway" are one group, shown with the spelling that comes first.
 */
export function totalsBy(entries: Entry[], type: EntryType, field: GroupKey): GroupTotal[] {
  const groups = new Map<string | null, GroupTotal>()
  for (const entry of entries) {
    if (entry.type !== type || !countsTowardTotals(entry)) continue
    const key = entry[field] ?? null
    const groupKey = key === null ? null : toGroupKey(field, key)
    const group = groups.get(groupKey) ?? { key, total: 0 }
    groups.set(groupKey, { ...group, total: group.total + entry.amountInMain })
  }
  return [...groups.values()].sort((a, b) => b.total - a.total)
}

/** Names are typed by hand, so they are compared loosely. IDs must match exactly. */
export function toGroupKey(field: GroupKey, value: string): string {
  return field === 'merchant' || field === 'via' ? toNameKey(value) : value
}

function totalOf(entries: Entry[], type: EntryType): number {
  return entries
    .filter((entry) => entry.type === type && countsTowardTotals(entry))
    .reduce((sum, entry) => sum + entry.amountInMain, 0)
}
