import { useMemo } from 'react'
import { groupByDay, monthsByFirstDay } from '../../core/domain/days'
import type { Entry, EntryType } from '../../core/domain/entry'
import { filterEntries, type EntryFilters } from '../../core/domain/filters'
import { toNameKey } from '../../core/domain/names'
import { highestSpending } from '../../core/domain/pulse'
import { lastEntryFor, namesUsed } from '../../core/domain/suggestions'
import { summarize } from '../../core/domain/totals'
import type { EntryService } from '../../core/services/entries'
import { useData } from './data'
import { useServices } from './services'

const NO_FILTERS: EntryFilters = {}

/** Pass `filters` from `useFilters`, or keep the object stable, so the work is not repeated. */
export function useEntries(filters: EntryFilters = NO_FILTERS): Entry[] {
  const { entries } = useData()
  return useMemo(() => filterEntries(entries, filters), [entries, filters])
}

export function useEntry(id: string): Entry | undefined {
  return useData().entries.find((entry) => entry.id === id && entry.deletedAt === undefined)
}

/** Everything History shows about the matching entries. */
export function useHistory(filters?: EntryFilters) {
  const entries = useEntries(filters)
  const { monthStartDay } = useData().settings
  return useMemo(() => {
    const days = groupByDay(entries)
    return {
      days,
      months: monthsByFirstDay(days, monthStartDay),
      count: entries.length,
      summary: summarize(entries),
      /** The tallest peak, which the others are measured against. */
      highest: highestSpending(entries),
    }
  }, [entries, monthStartDay])
}

export function useEntryActions(): EntryService {
  return useServices().entries
}

export function useSuggestions(type: EntryType) {
  const { entries } = useData()
  return useMemo(
    () => ({
      merchants: namesUsed(entries, 'merchant', type),
      vias: namesUsed(entries, 'via', type),
      lastEntryFor: (merchant: string) => lastEntryFor(entries, merchant, type),
    }),
    [entries, type],
  )
}

/** Names offered as filters, from spending and income together. */
export function useFilterOptions(): { merchants: string[]; vias: string[] } {
  const { entries } = useData()
  return useMemo(
    () => ({ merchants: allNames(entries, 'merchant'), vias: allNames(entries, 'via') }),
    [entries],
  )
}

function allNames(entries: Entry[], field: 'merchant' | 'via'): string[] {
  const names = new Map<string, string>()
  for (const type of ['spending', 'income'] as const) {
    for (const name of namesUsed(entries, field, type)) {
      if (!names.has(toNameKey(name))) names.set(toNameKey(name), name)
    }
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b))
}
