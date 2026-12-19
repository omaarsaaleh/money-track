import type { EntryType } from '../../../core/domain/entry'
import type { EntryFilters } from '../../../core/domain/filters'
import type { Period } from '../../../core/domain/month'
import { filtersToSearch } from '../../hooks'

/** History with only the entries behind one category total. Other filters stay on. */
export function historyLink(
  filters: EntryFilters,
  type: EntryType,
  categoryId: string | null,
  { start, end }: Period,
): string {
  return `/history?${filtersToSearch({ ...filters, type, categoryId, from: start, to: end })}`
}
