// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addFakeDialogs } from '../../testing'
import { entry, openScreen } from './testing'

beforeEach(() => {
  addFakeDialogs()
  vi.useFakeTimers({ now: new Date('2026-12-19T12:00:00') })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const isPressed = (name: string | RegExp) => button(name).getAttribute('aria-pressed') === 'true'
const notice = () => screen.getByRole('status', { name: 'Last action' }).textContent
const undoButton = () => screen.queryByRole('button', { name: 'Undo' })
const openTab = (name: string) => {
  fireEvent.click(screen.getByRole('link', { name }))
  return wait()
}
const amount = () => screen.getByText('Amount').parentElement?.textContent

async function tap(...names: (string | RegExp)[]) {
  for (const name of names) {
    fireEvent.click(button(name))
    await wait()
  }
}
const typeAmount = (text: string) =>
  tap(...[...text].map((key) => (key === '.' ? 'Decimal point' : key)))

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function closeDetails() {
  await tap('Done')
  await wait(300)
}

const lunch = entry({ merchant: 'Subway', categoryId: 'food', via: 'Talabat' })

test('saves a basic entry, confirms it and starts over', async () => {
  const { saved } = await openScreen(['/'])
  expect(button('Save').hasAttribute('disabled')).toBe(true)
  await typeAmount('1250.5')
  expect(amount()).toBe('Amount 1,250.5 EGP')
  await tap('Food')
  await tap('Save')

  expect(saved()).toHaveLength(1)
  expect(saved()[0]).toMatchObject({
    type: 'spending',
    amount: 125050,
    currency: 'EGP',
    categoryId: 'food',
    date: '2026-12-19',
  })
  expect(saved()[0]).not.toHaveProperty('merchant')
  expect(notice()).toBe('Saved 1,250.50 EGP')
  expect(isPressed('Food')).toBe(false)
})

test('Undo deletes the entry', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('5')
  expect(notice()).toBe('')
  await tap('Save')
  await tap('Undo')
  expect(saved()[0]?.deletedAt).toBeDefined()
  expect(notice()).toBe('Entry removed')
  expect(undoButton()).toBeNull()
})

test('says so when Undo fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { storage, saved } = await openScreen(['/'])
  await typeAmount('5')
  await tap('Save')
  vi.spyOn(storage.entries, 'update').mockRejectedValueOnce(new Error('Disk is full'))
  await tap('Undo')
  expect(notice()).toBe('Could not undo. The entry is still saved.')
  expect(saved()[0]?.deletedAt).toBeUndefined()
})

test('the confirmation takes the place of the amount, not of a toast', async () => {
  await openScreen(['/'])
  await typeAmount('5')
  await tap('Save')
  expect(screen.getAllByRole('status').map(({ textContent }) => textContent)).toEqual([
    'Saved 5 EGP',
    '',
  ])
  expect(screen.queryByText('Amount')).toBeNull()
})

test('the confirmation makes way for a digit and does not come back', async () => {
  await openScreen(['/'])
  await typeAmount('5')
  await tap('Save')
  await typeAmount('7')
  expect(notice()).toBe('')
  expect(undoButton()).toBeNull()
  await tap('Delete last digit')
  expect(undoButton()).toBeNull()
  expect(amount()).toBe('Amount 0 EGP')
})

test('the confirmation makes way for another currency', async () => {
  await openScreen(['/'])
  await typeAmount('5')
  await tap('Save', 'More details')
  fill('Currency', 'USD')
  await closeDetails()
  expect(undoButton()).toBeNull()
  expect(button(/^Paid in USD/)).toBeTruthy()
})

test('the confirmation goes away after 10 seconds', async () => {
  await openScreen(['/'])
  await typeAmount('5')
  await tap('Save')
  await wait(9_000)
  expect(undoButton()).not.toBeNull()
  await wait(1_000)
  expect(undoButton()).toBeNull()
  expect(amount()).toBe('Amount 0 EGP')
})

test('keeps an unfinished entry while looking at another tab', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('18')
  await tap('Food')
  await openTab('History tab')
  vi.setSystemTime(new Date('2026-12-20T08:00:00'))
  await openTab('Add tab')
  expect(amount()).toBe('Amount 18 EGP')
  expect(isPressed('Food')).toBe(true)
  await tap('Save')
  expect(saved()[0]?.date).toBe('2026-12-20')
  await openTab('History tab')
  await openTab('Add tab')
  expect(amount()).toBe('Amount 0 EGP')
  expect(isPressed('Food')).toBe(false)
})

test('errors take the place of the details row until something changes', async () => {
  await openScreen(['/'])
  await typeAmount('0')
  await tap('Save')
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'More details' })).toBeNull()
  await typeAmount('5')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(button('More details')).toBeTruthy()
})

test('a hidden category is never filled in from a merchant', async () => {
  const { saved } = await openScreen(['/'], [entry({ merchant: 'Kiosk', categoryId: 'old' })])
  await typeAmount('5')
  await tap('More details', 'Kiosk')
  await closeDetails()
  expect(screen.queryByRole('button', { name: 'Old habit' })).toBeNull()
  await tap('Save')
  expect(saved()[1]).toMatchObject({ merchant: 'Kiosk' })
  expect(saved()[1]).not.toHaveProperty('categoryId')
})

test('changing the currency clears the cost', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('20')
  await tap('More details')
  fill('Currency', 'USD')
  await closeDetails()
  await tap(/^Cost in EGP/)
  await typeAmount('980')
  await tap(/^Details/)
  fill('Currency', 'EUR')
  await closeDetails()
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Enter the cost in EGP')
  expect(saved()).toHaveLength(0)
})

test('a double tap saves once', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('5')
  const save = button('Save')
  fireEvent.click(save)
  fireEvent.click(save)
  await wait()
  expect(saved()).toHaveLength(1)
})

test('keeps everything typed when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { save, saved } = await openScreen(['/'])
  save.mockRejectedValueOnce(new Error('Disk is full'))
  await typeAmount('45')
  await tap('Food')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('This entry was not saved. Try again.')
  expect(amount()).toBe('Amount 45 EGP')
  expect(isPressed('Food')).toBe(true)
  await tap('Save')
  expect(saved()).toHaveLength(1)
})

test('refuses an amount of zero', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('0')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Amount must be more than zero')
  expect(saved()).toHaveLength(0)
})

test('tapping a category again clears it', async () => {
  await openScreen(['/'])
  await tap('Food')
  expect(isPressed('Food')).toBe(true)
  await tap('Food')
  expect(isPressed('Food')).toBe(false)
})

test('income has its own categories and no via', async () => {
  const { saved } = await openScreen(['/'], [lunch])
  await tap('Food', 'More details', 'Subway')
  await closeDetails()
  fireEvent.click(screen.getByLabelText('Income'))
  expect(screen.queryByRole('button', { name: 'Food' })).toBeNull()
  await typeAmount('9')
  await tap(/^Details/)
  expect(screen.getByLabelText('From')).toBeTruthy()
  expect(screen.queryByLabelText('Via')).toBeNull()
  await closeDetails()
  await tap('Save')
  const income = saved().find(({ type }) => type === 'income')
  expect(income).toBeDefined()
  expect(income).not.toHaveProperty('categoryId')
  expect(income).not.toHaveProperty('via')
})

test('a known merchant fills in its last category and via', async () => {
  const { saved } = await openScreen(['/'], [lunch])
  await typeAmount('185')
  await tap('More details', 'Subway')
  expect(screen.getByLabelText<HTMLInputElement>('Via').value).toBe('Talabat')
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }))
  await wait()
  expect(saved()[1]).toMatchObject({ merchant: 'Subway', via: 'Talabat', categoryId: 'food' })
})

test('a merchant never replaces what the user chose', async () => {
  await openScreen(['/'], [lunch])
  await tap('Fun', 'More details')
  fill('Via', 'Elmenus')
  await tap('Subway')
  expect(screen.getByLabelText<HTMLInputElement>('Via').value).toBe('Elmenus')
  await closeDetails()
  expect(isPressed('Fun')).toBe(true)
  expect(button(/^Details/).textContent).toContain('Subway via Elmenus')
})

test('filled-in values follow the merchant when it changes', async () => {
  await openScreen(['/'], [lunch])
  await tap('More details', 'Subway')
  fill('Merchant', 'Somewhere new')
  expect(screen.getByLabelText<HTMLInputElement>('Via').value).toBe('')
  await closeDetails()
  expect(isPressed('Food')).toBe(false)
})

test('another currency needs its cost in the main currency', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('20')
  await tap('More details')
  fill('Currency', 'USD')
  await closeDetails()
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Enter the cost in EGP')
  expect(isPressed(/^Cost in EGP/)).toBe(true)
  await typeAmount('980')
  await tap('Save')
  expect(saved()[0]).toMatchObject({ amount: 2000, currency: 'USD', amountInMain: 98000 })

  // The next entry in another currency starts at the amount again, not at the cost.
  await tap('More details')
  fill('Currency', 'USD')
  await closeDetails()
  expect(isPressed(/^Paid in USD/)).toBe(true)
  await typeAmount('3')
  expect(button(/^Paid in USD/).textContent).toBe('Paid in USD3')
})

test('the number pad follows the decimals of the currency', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('12.5')
  await tap('More details')
  fill('Currency', 'other')
  fill('Currency code', 'jpy')
  await closeDetails()
  expect(screen.queryByRole('button', { name: 'Decimal point' })).toBeNull()
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('JPY amounts have no decimals')
  expect(saved()).toHaveLength(0)
})

test.each([
  ['US', 'Enter a three-letter currency code'],
  ['ZZZ', 'Currency is not valid'],
])('reopens the details when the currency code is %s', async (code, message) => {
  const { saved } = await openScreen(['/'])
  await typeAmount('12')
  await tap('More details')
  fill('Currency', 'other')
  fill('Currency code', code)
  await closeDetails()
  await tap('Save')
  const details = within(screen.getByRole('dialog'))
  expect(details.getByRole('alert').textContent).toBe(message)
  expect(saved()).toHaveLength(0)
})

test('uses the new day after midnight, unless a date was picked', async () => {
  const { saved } = await openScreen(['/'])
  await typeAmount('1')
  vi.setSystemTime(new Date('2026-12-20T08:00:00'))
  await tap('Save')
  await tap('More details')
  fill('Date', '2026-12-15')
  await closeDetails()
  expect(button(/^Details/).textContent).toContain('Tue 15 Dec')
  await typeAmount('2')
  await tap('Save')
  expect(saved().map(({ date }) => date)).toEqual(['2026-12-20', '2026-12-15'])
})
