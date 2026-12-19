import type { Entry, EntryType } from './entry'
import { toGroupKey, type GroupKey } from './totals'

/** Leave a field out to ignore it. Use null to find entries where it is empty. */
export type EntryFilters = {
  type?: EntryType
  from?: string
  to?: string
  search?: string
} & { [Field in GroupKey]?: string | null }

export const GROUP_FIELDS: GroupKey[] = ['categoryId', 'merchant', 'via', 'paymentMethodId']

/** Matching entries, newest first. Deleted entries are always left out. */
export function filterEntries(entries: Entry[], filters: EntryFilters = {}): Entry[] {
  return entries.filter((entry) => matches(entry, filters)).sort(newestFirst)
}

function matches(entry: Entry, filters: EntryFilters): boolean {
  if (entry.deletedAt !== undefined) return false
  if (filters.type !== undefined && entry.type !== filters.type) return false
  if (filters.from !== undefined && entry.date < filters.from) return false
  if (filters.to !== undefined && entry.date > filters.to) return false

  const fieldsMatch = GROUP_FIELDS.every((field) =>
    matchesField(field, entry[field], filters[field]),
  )
  return fieldsMatch && matchesSearch(entry, filters.search)
}

function matchesField(field: GroupKey, value: string | undefined, wanted?: string | null) {
  if (wanted === undefined) return true
  if (wanted === null || value === undefined) return wanted === null && value === undefined
  return toGroupKey(field, value) === toGroupKey(field, wanted)
}

function matchesSearch(entry: Entry, search = ''): boolean {
  const term = search.trim().toLowerCase()
  if (term === '') return true
  return [entry.merchant, entry.via, entry.note].some((text) => text?.toLowerCase().includes(term))
}

export function newestFirst(a: Entry, b: Entry): number {
  return descending(a.date, b.date) || descending(a.createdAt, b.createdAt)
}

/** Dates sort correctly as plain text, so they do not need the slower `localeCompare`. */
function descending(a: string, b: string): number {
  if (a === b) return 0
  return a < b ? 1 : -1
}
