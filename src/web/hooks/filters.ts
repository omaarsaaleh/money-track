import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { GROUP_FIELDS, type EntryFilters } from '../../core/domain/filters'
import { isValidDate } from '../../core/domain/month'
import { toGroupKey, type GroupKey } from '../../core/domain/totals'
import type { FilterGroup } from '../ui'
import { useFilterOptions } from './entries'
import {
  useCategories,
  useCategoryLookup,
  usePaymentMethodLookup,
  usePaymentMethods,
} from './settings'

/** Address value for entries where the field is empty. */
const EMPTY = '-'
const PARAMS = {
  type: 'type',
  categoryId: 'category',
  merchant: 'merchant',
  via: 'via',
  paymentMethodId: 'payment',
  from: 'from',
  to: 'to',
  search: 'q',
} as const

/** Filters live in the address, so Back works and Overview can link to a filtered History. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const groups = useFilterGroups(filters, (name, value) => set({ [name]: value }))

  /** Pass every change in one call. A second call in the same moment would undo the first. */
  function set(changes: { [Name in keyof typeof PARAMS]?: string | null }) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [name, value] of Object.entries(changes)) {
          const param = PARAMS[name as keyof typeof PARAMS]
          if (value) next.set(param, value)
          else next.delete(param)
        }
        return next
      },
      { replace: true },
    )
  }

  return {
    filters,
    groups,
    activeCount: countActive(filters),
    set,
    clear: () => setParams({}, { replace: true }),
  }
}

function useFilterGroups(
  filters: EntryFilters,
  onChange: (name: keyof typeof PARAMS, value: string | null) => void,
): FilterGroup[] {
  const spending = useCategories('spending')
  const income = useCategories('income')
  const categoryFor = useCategoryLookup()
  const paymentMethods = usePaymentMethods()
  const paymentMethodFor = usePaymentMethodLookup()
  const { merchants, vias } = useFilterOptions()

  const group = (
    label: string,
    name: GroupKey,
    options: FilterGroup['options'],
    chosenLabel: (value: string) => string = (value) => value,
  ): FilterGroup => {
    const wanted = filters[name] === null ? EMPTY : (filters[name] ?? null)
    const listed = options.find(
      (option) => wanted !== null && toGroupKey(name, option.value) === toGroupKey(name, wanted),
    )
    const value = listed?.value ?? wanted
    return {
      label,
      // A hidden category can still be the active filter, so keep it visible.
      options:
        value === null || listed ? options : [{ value, label: chosenLabel(value) }, ...options],
      value,
      onChange: (next) => onChange(name, next),
    }
  }

  return [
    group(
      'Category',
      'categoryId',
      [
        ...[...spending, ...income].map(({ id, name }) => ({ value: id ?? EMPTY, label: name })),
        { value: EMPTY, label: 'Uncategorized' },
      ],
      (id) => categoryFor(id).name,
    ),
    group('Merchant', 'merchant', merchants.map(asOption)),
    group('Via', 'via', vias.map(asOption)),
    group(
      'Payment method',
      'paymentMethodId',
      paymentMethods.map(({ id, name }) => ({ value: id, label: name })),
      (id) => paymentMethodFor(id) ?? id,
    ),
  ]
}

const asOption = (name: string) => ({ value: name, label: name })

/** A date range counts once. Search is not counted, because its box is always visible. */
function countActive({ from, to, ...rest }: EntryFilters): number {
  const others = Object.keys(rest).filter((name) => name !== 'search').length
  return others + (from || to ? 1 : 0)
}

/** The address of a filtered screen, without the "?". The opposite of `readFilters`. */
export function filtersToSearch(filters: EntryFilters): string {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    params.set(PARAMS[name as keyof typeof PARAMS], value ?? EMPTY)
  }
  return params.toString()
}

function readFilters(params: URLSearchParams): EntryFilters {
  const filters: EntryFilters = {}
  const type = params.get(PARAMS.type)
  if (type === 'spending' || type === 'income') filters.type = type

  for (const name of GROUP_FIELDS) {
    const value = params.get(PARAMS[name])
    if (value) filters[name] = value === EMPTY ? null : value
  }
  for (const name of ['from', 'to'] as const) {
    const value = params.get(PARAMS[name])
    if (value && isValidDate(value)) filters[name] = value
  }
  const search = params.get(PARAMS.search)
  if (search) filters.search = search
  return filters
}
