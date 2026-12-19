import type { Entry, EntryType } from './entry'
import type { GroupKey } from './totals'

/** Leave a field out to ignore it. Use null to find entries where it is empty. */
export type EntryFilters = {
  type?: EntryType
  from?: string
  to?: string
  search?: string
} & { [Field in GroupKey]?: string | null }

const GROUP_FIELDS: GroupKey[] = ['categoryId', 'merchant', 'via', 'paymentMethodId']

/** Matching entries, newest first. Deleted entries are always left out. */
export function filterEntries(entries: Entry[], filters: EntryFilters = {}): Entry[] {
  return entries.filter((entry) => matches(entry, filters)).sort(newestFirst)
}

function matches(entry: Entry, filters: EntryFilters): boolean {
  if (entry.deletedAt !== undefined) return false
  if (filters.type !== undefined && entry.type !== filters.type) return false
  if (filters.from !== undefined && entry.date < filters.from) return false
  if (filters.to !== undefined && entry.date > filters.to) return false

  const fieldsMatch = GROUP_FIELDS.every(
    (field) => filters[field] === undefined || (entry[field] ?? null) === filters[field],
  )
  return fieldsMatch && matchesSearch(entry, filters.search)
}

function matchesSearch(entry: Entry, search = ''): boolean {
  const term = search.trim().toLowerCase()
  if (term === '') return true
  return [entry.merchant, entry.via, entry.note].some((text) => text?.toLowerCase().includes(term))
}

function newestFirst(a: Entry, b: Entry): number {
  return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
}
