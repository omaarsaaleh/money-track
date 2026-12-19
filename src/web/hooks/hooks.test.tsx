// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, type Settings } from '../../core/domain/settings'
import { createMemoryStorage } from '../../core/storage/memory'
import { anEntry } from '../../core/testing'
import type { Entry } from '../../core/domain/entry'
import {
  useFilterOptions,
  useFilters,
  useMonthAround,
  useMonthSeries,
  useOverview,
  useSettings,
  useToday,
} from '.'
import { DataProvider } from './data'
import { createServices, ServicesProvider } from './services'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 19, 12), toFake: ['Date'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

type Options = { entries?: Entry[]; settings?: Partial<Settings>; path?: string }

async function render<Value>(hook: () => Value, options: Options = {}) {
  const services = createServices(
    createMemoryStorage(options.entries, { ...DEFAULT_SETTINGS, ...options.settings }),
  )
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[options.path ?? '/']}>
      <ServicesProvider services={services}>
        <DataProvider loading={null} failed={null}>
          {children}
        </DataProvider>
      </ServicesProvider>
    </MemoryRouter>
  )
  const view = renderHook(hook, { wrapper })
  await act(async () => {})
  return view.result
}

const spending = (id: string, date: string, amount: number) => anEntry({ id, date, amount })

describe('useOverview', () => {
  it('compares the same part of both months, even with entries dated later', async () => {
    const entries = [
      spending('a', '2026-12-10', 100),
      spending('rent', '2026-12-28', 5000),
      spending('b', '2026-11-10', 100),
      spending('old rent', '2026-11-28', 5000),
    ]
    const { current } = await render(() => useOverview(0), { entries })
    expect(current.summary.spent).toBe(5100)
    expect(current.spentToCompare).toBe(100)
    expect(current.previousSpent).toBe(100)
    expect(current.comparedWith).toEqual({ start: '2026-11-01', end: '2026-11-19' })
  })

  it('compares whole months once a month is over', async () => {
    const entries = [spending('nov', '2026-11-28', 700), spending('oct', '2026-10-30', 300)]
    const { current } = await render(() => useOverview(1), { entries })
    expect(current.spentToCompare).toBe(700)
    expect(current.previousSpent).toBe(300)
  })
})

describe('useMonthSeries', () => {
  it('shows six months, oldest first, and stops the current one today', async () => {
    const entries = [spending('a', '2026-12-02', 100), spending('b', '2026-11-30', 40)]
    const { current } = await render(() => useMonthSeries(0), { entries })
    expect(current.map(({ monthsBack }) => monthsBack)).toEqual([5, 4, 3, 2, 1, 0])
    expect(current[5]?.days).toHaveLength(19)
    expect(current[5]?.days[1]).toBe(100)
    expect(current[4]?.days).toHaveLength(30)
    expect(current[4]?.days[29]).toBe(40)
  })

  it('stays still within six months, then moves by six', async () => {
    const settings = { monthStartDay: 25 }
    const near = await render(() => useMonthSeries(5), { settings })
    expect(near.current[5]?.period).toEqual({ start: '2026-11-25', end: '2026-12-24' })
    const far = await render(() => useMonthSeries(7), { settings })
    expect(far.current[5]).toMatchObject({ monthsBack: 6, period: { start: '2026-05-25' } })
  })
})

it('finds a day in its month, without the entry being edited', async () => {
  const entries = [spending('a', '2026-12-02', 100), spending('b', '2026-12-02', 40)]
  const { current } = await render(() => useMonthAround('2026-12-02', 'a'), { entries })
  expect(current.day).toBe(1)
  expect(current.days[1]).toBe(40)
})

it('totals the month, with the typed amount in place of the edited entry', async () => {
  const entries = [spending('a', '2026-12-02', 100), spending('c', '2026-11-30', 999)]
  const { current } = await render(() => useMonthAround('2026-12-02', 'a', 60), { entries })
  expect(current.spent).toEqual({ before: 100, after: 60 })
})

describe('useFilters', () => {
  it('reads filters from the address', async () => {
    const { current } = await render(() => useFilters(), {
      path: '/history?category=-&merchant=Subway&q=lunch&type=spending',
    })
    expect(current.filters).toEqual({
      categoryId: null,
      merchant: 'Subway',
      search: 'lunch',
      type: 'spending',
    })
    expect(current.activeCount).toBe(3)
  })

  it('offers one option per merchant, whatever the spelling', async () => {
    const entries = [
      anEntry({ id: 'a', merchant: 'Amazon' }),
      anEntry({ id: 'b', merchant: 'amazon', type: 'income' }),
    ]
    const options = await render(() => useFilterOptions(), { entries })
    expect(options.current.merchants).toEqual(['Amazon'])

    const filters = await render(() => useFilters(), { entries, path: '/?merchant=AMAZON' })
    const merchants = filters.current.groups.find(({ label }) => label === 'Merchant')
    expect(merchants).toMatchObject({
      value: 'Amazon',
      options: [{ value: 'Amazon', label: 'Amazon' }],
    })
  })

  it('keeps a hidden category visible while it is the filter', async () => {
    const categories = DEFAULT_SETTINGS.categories.map((category) =>
      category.id === 'food' ? { ...category, hidden: true } : category,
    )
    const { current } = await render(() => useFilters(), {
      settings: { categories },
      path: '/?category=food',
    })
    expect(current.groups[0]?.options[0]).toEqual({ value: 'food', label: 'Food' })
  })

  it('counts a date range once and ignores dates that do not exist', async () => {
    const range = await render(() => useFilters(), { path: '/?from=2026-12-01&to=2026-12-31' })
    expect(range.current.activeCount).toBe(1)
    const broken = await render(() => useFilters(), { path: '/?from=abc&to=2026-02-30' })
    expect(broken.current.filters).toEqual({})
  })

  it('applies several changes at once', async () => {
    const result = await render(() => useFilters())
    act(() => result.current.set({ type: 'income', categoryId: 'salary' }))
    expect(result.current.filters).toEqual({ type: 'income', categoryId: 'salary' })
  })
})

it('moves to the new day when the app is opened again after midnight', async () => {
  const result = await render(() => useToday())
  expect(result.current).toBe('2026-12-19')
  vi.setSystemTime(new Date(2026, 11, 20, 0, 5))
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(result.current).toBe('2026-12-20')
})

it('locks the currency once any entry exists, even a deleted one', async () => {
  const entries = [anEntry({ deletedAt: '2026-12-19T10:00:00.000Z' })]
  expect((await render(() => useSettings(), { entries })).current.isCurrencyLocked).toBe(true)
  expect((await render(() => useSettings())).current.isCurrencyLocked).toBe(false)
})
