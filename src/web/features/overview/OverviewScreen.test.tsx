// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Entry } from '../../../core/domain/entry'
import { addFakeDialogs, anEntry, createMemoryStorage, sampleSettings } from '../../testing'

const settings = sampleSettings({
  categories: [
    { id: 'food', type: 'spending', name: 'Food', hidden: false },
    { id: 'bills', type: 'spending', name: 'Bills', hidden: false },
    { id: 'salary', type: 'income', name: 'Salary', hidden: false },
  ],
  paymentMethods: [],
})

let nextId = 0
const entry = (date: string, pounds: number, rest: Partial<Entry> = {}) =>
  anEntry({
    id: `e${nextId++}`,
    amount: pounds * 100,
    date,
    createdAt: `${date}T10:00:00.000Z`,
    ...rest,
  })

const sample = () => [
  entry('2026-12-18', 300, { categoryId: 'food', merchant: 'Subway' }),
  entry('2026-12-10', 100),
  entry('2026-12-01', 1000, { type: 'income', categoryId: 'salary' }),
  entry('2026-11-10', 150, { categoryId: 'bills' }),
  entry('2026-11-25', 900, { categoryId: 'food' }),
  entry('2026-09-05', 70, { categoryId: 'food' }),
]

function Elsewhere() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <p data-testid="address">{pathname + search}</p>
      <button onClick={() => navigate('/overview')}>Overview tab</button>
    </>
  )
}

async function openOverview(entries: Entry[], path = '/overview') {
  const storage = createMemoryStorage(entries, settings)
  // A fresh copy, because the selected month outlives the component.
  vi.resetModules()
  const { default: OverviewScreen } = await import('./OverviewScreen')
  const { TestApp } = await import('../../testing')
  render(
    <TestApp storage={storage} paths={[path]}>
      <Routes>
        <Route path="/overview" element={<OverviewScreen />} />
        <Route path="*" element={<Elsewhere />} />
      </Routes>
    </TestApp>,
  )
  await act(async () => {})
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 19, 12), toFake: ['Date'] })
  addFakeDialogs()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const text = () => document.querySelector('main')?.textContent ?? ''
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const press = (name: string | RegExp) => userEvent.click(button(name))
const address = () => new URL(screen.getByTestId('address').textContent ?? '', 'http://localhost')

test('leads with this month and compares the same days', async () => {
  await openOverview(sample())
  expect(text()).toContain('Spent so far400 EGP')
  expect(text()).toContain('250 more than by 19 Nov')
  expect(text()).toContain('Left600')
})

test('separates entries dated later from the comparison', async () => {
  await openOverview([...sample(), entry('2026-12-28', 700)])
  expect(text()).toContain('Spent this month1,100 EGP')
  expect(text()).toContain('Includes 700 dated later')
  expect(text()).toContain('250 more than by 19 Nov')
})

test('moves back to the first month with entries and never past the current one', async () => {
  await openOverview(sample())
  expect(button('Next month')).toHaveProperty('disabled', true)
  await press('Previous month')
  expect(text()).toContain('1,050 EGP')
  expect(text()).toContain('Nothing spent the month before')
  await press('Previous month')
  expect(screen.getByRole('heading', { name: 'October' })).toBeTruthy()
  expect(text()).toContain('No spending recorded.')
  await press('Previous month')
  expect(button('Previous month')).toHaveProperty('disabled', true)
})

test('selects a month from the chart, which also names empty months', async () => {
  await openOverview(sample())
  expect(button('October: spent 0, income 0')).toBeTruthy()
  await press('November: spent 1,050, income 0')
  expect(screen.getByRole('heading', { name: 'November' })).toBeTruthy()
  expect(button(/^November/).getAttribute('aria-pressed')).toBe('true')
  expect(button(/^December/).getAttribute('aria-pressed')).toBe('false')
})

test.each([
  [/Uncategorized/, 'spending', '-'],
  [/Food/, 'spending', 'food'],
  [/Salary/, 'income', 'salary'],
])('opens History for a category (%s)', async (name, type, category) => {
  await openOverview(sample())
  await press(name)
  expect(address().pathname).toBe('/history')
  expect(Object.fromEntries(address().searchParams)).toEqual({
    type,
    category,
    from: '2026-12-01',
    to: '2026-12-31',
  })
})

test('keeps the month after a visit to History', async () => {
  await openOverview(sample())
  await press('Previous month')
  await press(/Bills/)
  await press('Overview tab')
  expect(screen.getByRole('heading', { name: 'November' })).toBeTruthy()
})

test('says when filters are on, carries them to History and clears them', async () => {
  await openOverview(sample(), '/overview?merchant=Subway')
  expect(text()).toContain('Only Subway')
  expect(text()).toContain('300 EGP')
  expect(text()).not.toContain('Left')
  await press('Clear filters')
  expect(text()).toContain('400 EGP')
  expect(text()).not.toContain('Only')
})

test('does not claim nothing was spent when filters hide the rest', async () => {
  await openOverview(sample(), '/overview?merchant=Subway')
  expect(text()).toContain('Nothing matching by 19 Nov')
  expect(text()).not.toContain('Nothing spent')
})

test('the month chart follows the filters', async () => {
  await openOverview(sample(), '/overview?category=food')
  expect(button('December: spent 300, income 0')).toBeTruthy()
  expect(button('November: spent 900, income 0')).toBeTruthy()
})

test('selects the right month from the chart while an older one is selected', async () => {
  await openOverview([...sample(), entry('2026-03-05', 40)])
  await press('October: spent 0, income 0')
  await press(/^November/)
  expect(screen.getByRole('heading', { name: 'November' })).toBeTruthy()
  // Seven months back, the chart shows January to June.
  await press(/^July/)
  await press('Previous month')
  await press('Previous month')
  await press('March: spent 40, income 0')
  expect(screen.getByRole('heading', { name: 'March' })).toBeTruthy()
  expect(text()).toContain('Spent40 EGP')
  expect(button(/^March/).getAttribute('aria-pressed')).toBe('true')
})

test('keeps the active filters when opening History', async () => {
  await openOverview(sample(), '/overview?merchant=Subway')
  await press(/Food/)
  expect(address().searchParams.get('merchant')).toBe('Subway')
})

test('clearing filters keeps the month', async () => {
  await openOverview(sample(), '/overview?category=food')
  await press('Previous month')
  await press('Clear filters')
  expect(screen.getByRole('heading', { name: 'November' })).toBeTruthy()
})

test('links to Settings, where backup comes first, when a backup is due', async () => {
  await openOverview(sample())
  await userEvent.click(screen.getByRole('link', { name: /backup/ }))
  expect(address().pathname).toBe('/settings')
})

test('does not mention a backup for recent entries', async () => {
  await openOverview([entry('2026-12-18', 20)])
  expect(screen.queryByRole('link', { name: /backup/ })).toBeNull()
})

test('welcomes a first run instead of showing empty charts', async () => {
  await openOverview([])
  expect(text()).toContain('Nothing here yet')
  expect(screen.queryByText('Month by month')).toBeNull()
  expect(button('Settings')).toBeTruthy()
  await press('Add an entry')
  expect(address().pathname).toBe('/add')
})
