import { countsTowardTotals, type Entry, type EntryType } from './entry'

export type Summary = { spent: number; income: number; left: number }

export type GroupKey = 'categoryId' | 'merchant' | 'via' | 'paymentMethodId'

/** `key` is null for entries where the field is empty. */
export type GroupTotal = { key: string | null; total: number }

export function summarize(entries: Entry[]): Summary {
  const spent = totalOf(entries, 'spending')
  const income = totalOf(entries, 'income')
  return { spent, income, left: income - spent }
}

/** Totals for one type, grouped by a field, largest first. */
export function totalsBy(entries: Entry[], type: EntryType, field: GroupKey): GroupTotal[] {
  const totals = new Map<string | null, number>()
  for (const entry of entries) {
    if (entry.type !== type || !countsTowardTotals(entry)) continue
    const key = entry[field] ?? null
    totals.set(key, (totals.get(key) ?? 0) + entry.amountInMain)
  }
  return [...totals].map(([key, total]) => ({ key, total })).sort((a, b) => b.total - a.total)
}

function totalOf(entries: Entry[], type: EntryType): number {
  return entries
    .filter((entry) => entry.type === type && countsTowardTotals(entry))
    .reduce((sum, entry) => sum + entry.amountInMain, 0)
}
