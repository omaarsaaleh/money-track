// @vitest-environment jsdom
import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { addFakeDialogs } from '../../testing'
import { anEntry, renderHistory } from './test-data'

/** Acts as if the end of the list came into view. */
let reachEnd = () => {}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 19, 12), toFake: ['Date'] })
  addFakeDialogs()
  // jsdom has no scrolling or IntersectionObserver.
  window.scrollTo = vi.fn()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(onChange: (changes: { isIntersecting: boolean }[]) => void) {
        reachEnd = () => onChange([{ isIntersecting: true }])
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const day = (name: string) => screen.getByRole('region', { name })
const rows = () => screen.queryAllByRole('listitem').map((row) => row.textContent)
const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const address = () => screen.getByTestId('address').textContent

describe('days and rows', () => {
  test('a day total leaves out refunds and income', async () => {
    await renderHistory([
      anEntry({ merchant: 'Subway', amount: 18500 }),
      anEntry({ merchant: 'Amazon', amount: 90000, refundedAt: '2026-12-19T10:00:00.000Z' }),
      anEntry({ type: 'income', merchant: 'Employer', amount: 3200000, categoryId: 'salary' }),
    ])
    expect(within(day('Today')).getByText('Spent 185')).toBeTruthy()
    expect(screen.getByText('900').tagName).toBe('S')
    expect(screen.getByText('Refunded')).toBeTruthy()
    expect(screen.getByText('+32,000')).toBeTruthy()
  })

  test('a day with only income or refunds shows no spending', async () => {
    await renderHistory([anEntry({ refundedAt: '2026-12-19T10:00:00.000Z' })])
    expect(day('Today').textContent).not.toContain('Spent')
  })

  test('describes each kind of entry', async () => {
    await renderHistory([
      anEntry({ merchant: 'Subway', via: 'Talabat', categoryId: 'food', note: 'Lunch' }),
      anEntry({ categoryId: 'food' }),
      anEntry(),
      anEntry({ merchant: 'Claude', amount: 2000, currency: 'USD', amountInMain: 98000 }),
    ])
    expect(rows()).toEqual([
      'Subway via TalabatFood · Lunch100',
      'Food100',
      'Uncategorized100',
      'ClaudeUncategorized98020 USD',
    ])
  })

  test('a long list starts short, and its totals stay whole', async () => {
    await renderHistory(Array.from({ length: 200 }, () => anEntry()))
    expect(rows()).toHaveLength(60)
    // Once for the day, and once for its month.
    expect(screen.getAllByText('Spent 20,000')).toHaveLength(2)
  })

  test('starts each month with its name and what was spent', async () => {
    await renderHistory([
      anEntry({ date: '2026-12-02', amount: 10000 }),
      anEntry({ date: '2026-12-01', amount: 5000 }),
      anEntry({ date: '2026-11-30', amount: 7000 }),
    ])
    const months = screen.getAllByRole('heading', { level: 2 })
    expect(months.map((month) => month.parentElement?.textContent)).toEqual([
      'DecemberSpent 150',
      'NovemberSpent 70',
    ])
  })
})

describe('long lists', () => {
  const longList = () =>
    Array.from({ length: 150 }, (_, index) => anEntry({ merchant: `Shop ${index}` }))

  test('adds rows when the end comes near, until all are shown', async () => {
    await renderHistory(longList())
    act(() => reachEnd())
    expect(rows()).toHaveLength(120)
    act(() => reachEnd())
    expect(rows()).toHaveLength(150)
  })

  test('keeps the place and the rows after coming back from Edit', async () => {
    await renderHistory(longList(), '/history?type=spending')
    act(() => reachEnd())
    vi.stubGlobal('scrollY', 2500)
    await press(/Shop 100/)
    await press('Edit')
    expect(rows()).toHaveLength(0)
    await press('Go back')
    expect(address()).toBe('/history?type=spending')
    expect(rows()).toHaveLength(120)
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 2500)
  })
})

describe('focus after deleting', () => {
  const focused = () => document.activeElement?.closest('button')?.textContent
  const remove = async (name: RegExp) => {
    await press(name)
    await press('Delete')
  }

  test('moves to the next row, and stays there after Undo by keyboard', async () => {
    await renderHistory([anEntry({ merchant: 'Subway' }), anEntry({ merchant: 'Uber' })])
    await remove(/Subway/)
    expect(focused()).toContain('Uber')
    screen.getByRole('button', { name: 'Undo' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(rows()).toHaveLength(2)
    expect(focused()).toContain('Uber')
  })

  test('moves to the row before when the last one is deleted', async () => {
    await renderHistory([anEntry({ merchant: 'Subway' }), anEntry({ merchant: 'Uber' })])
    await remove(/Uber/)
    expect(focused()).toContain('Subway')
  })

  test('moves to the list when no rows are left', async () => {
    await renderHistory([anEntry({ merchant: 'Subway' })])
    await remove(/Subway/)
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entries' }))
  })
})

describe('actions', () => {
  test('deletes without asking, and undoes it', async () => {
    await renderHistory([anEntry({ merchant: 'Subway' }), anEntry({ merchant: 'Uber' })])
    await press(/Subway/)
    await press('Delete')
    expect(rows()).toHaveLength(1)
    expect(screen.getByText('Subway deleted')).toBeTruthy()
    await press('Undo')
    expect(rows()).toHaveLength(2)
  })

  test('repeats with the date of today, and undoes it', async () => {
    await renderHistory([anEntry({ merchant: 'Subway', date: '2026-12-01' })])
    await press(/Subway/)
    await press('Repeat')
    expect(within(day('Today')).getByText('Subway')).toBeTruthy()
    await press('Undo')
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull()
    expect(rows()).toHaveLength(1)
  })

  test('refunds and undoes a refund', async () => {
    await renderHistory([anEntry({ merchant: 'Subway' })])
    await press(/Subway/)
    await press('Refund')
    expect(screen.getByText('Refunded')).toBeTruthy()
    await press(/Uncategorized/)
    await press('Undo refund')
    expect(screen.queryByText('Refunded')).toBeNull()
  })

  test('income has no refund', async () => {
    await renderHistory([anEntry({ type: 'income', merchant: 'Employer' })])
    await press(/Employer/)
    expect(screen.queryByRole('button', { name: 'Refund' })).toBeNull()
  })

  test('says so when a change was not saved, and keeps the sheet open', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const storage = await renderHistory([anEntry({ merchant: 'Subway' })])
    vi.spyOn(storage.entries, 'update').mockRejectedValueOnce(new Error('Disk full'))
    await press(/Subway/)
    await press('Delete')
    expect(screen.getByRole('alert').textContent).toBe('That was not saved. Nothing has changed.')
    await press('Delete')
    expect(rows()).toHaveLength(0)
  })

  test('opens the edit screen', async () => {
    await renderHistory([anEntry({ id: 'abc', merchant: 'Subway' })])
    await press(/Subway/)
    await press('Edit')
    expect(address()).toBe('/history/abc')
  })
})

describe('search and filters', () => {
  const entries = () => [
    anEntry({ merchant: 'Subway', via: 'Talabat', amount: 18500 }),
    anEntry({ merchant: 'Uber', date: '2026-11-30' }),
    anEntry({ note: 'talabat tip', refundedAt: '2026-12-19T10:00:00.000Z' }),
  ]

  test('searches while typing and sums up what it found', async () => {
    await renderHistory(entries())
    await userEvent.type(screen.getByRole('searchbox'), 'talabat')
    await waitFor(() => expect(screen.getByText('2 entries')).toBeTruthy())
    expect(address()).toBe('/history?q=talabat')
    expect(screen.getByText('185', { selector: 'p *' })).toBeTruthy()
    await press('Clear search')
    await waitFor(() => expect(rows()).toHaveLength(3))
  })

  test('filters by month, and removes one filter at a time', async () => {
    await renderHistory(entries(), '/history?type=spending')
    await press('Filters, 1 active')
    await press('Last month')
    await press('Done')
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Filters, 2 active' })).toBeTruthy()
    await press('Remove filter: Last month')
    expect(address()).toBe('/history?type=spending')
  })

  test('clearing the filters keeps the search', async () => {
    await renderHistory(entries(), '/history?q=talabat&type=spending&from=2026-12-01')
    await press('Filters, 2 active')
    await press('Clear all')
    expect(address()).toBe('/history?q=talabat')
  })

  test('offers to clear when nothing matches, and empties the search box', async () => {
    await renderHistory(entries(), '/history?q=nothing')
    expect(screen.getByText('Nothing matches')).toBeTruthy()
    await userEvent.click(screen.getByText('Clear search', { selector: 'button' }))
    expect(rows()).toHaveLength(3)
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
  })

  test('points to Add when there are no entries at all', async () => {
    await renderHistory([])
    await press('Add an entry')
    expect(address()).toBe('/add')
  })
})
