// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Entry } from '../../../core/domain/entry'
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
const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const toast = () => screen.getByRole('status').textContent
const openLink = (name: string) => {
  fireEvent.click(screen.getByRole('link', { name }))
  return wait()
}

async function tap(...names: (string | RegExp)[]) {
  for (const name of names) {
    fireEvent.click(button(name))
    await wait()
  }
}

async function fill(label: string, value: string) {
  fireEvent.change(input(label), { target: { value } })
  await wait()
}

/** Opens Add from Home, as the + in the tab bar does. */
const openAdd = (initial: Entry[] = []) => openScreen(['/', '/add'], initial)

const lunch = entry({ merchant: 'Subway', categoryId: 'food', via: 'Talabat' })

test('saves a basic entry, goes back Home and confirms it', async () => {
  const { saved } = await openAdd()
  expect(button('Save').hasAttribute('disabled')).toBe(true)
  await fill('Amount', '1250.5')
  await tap('Food', 'Save')

  expect(saved()).toHaveLength(1)
  expect(saved()[0]).toMatchObject({
    type: 'spending',
    amount: 125050,
    currency: 'EGP',
    categoryId: 'food',
    date: '2026-12-19',
  })
  expect(saved()[0]).not.toHaveProperty('merchant')
  expect(screen.getByText('Home screen')).toBeTruthy()
  expect(toast()).toBe('Saved 1,250.50 EGPUndo')

  await openLink('Add entry')
  expect(input('Amount').value).toBe('')
  expect(isPressed('Food')).toBe(false)
})

test('Undo deletes the entry', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '5')
  await tap('Save', 'Undo')
  expect(saved()[0]?.deletedAt).toBeDefined()
  expect(toast()).toBe('Entry removed')
})

test('says so when Undo fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { storage, saved } = await openAdd()
  await fill('Amount', '5')
  await tap('Save')
  vi.spyOn(storage.entries, 'update').mockRejectedValueOnce(new Error('Disk is full'))
  await tap('Undo')
  expect(toast()).toBe('Could not undo. The entry is still saved.')
  expect(saved()[0]?.deletedAt).toBeUndefined()
})

test('Close goes back Home, also when Add was opened from a link', async () => {
  await openAdd()
  await tap('Close')
  expect(screen.getByText('Home screen')).toBeTruthy()

  cleanup()
  await openScreen(['/add'])
  await tap('Close')
  expect(screen.getByText('Home screen')).toBeTruthy()
})

test('keeps an unfinished entry after closing or looking at another tab', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '18')
  await tap('Food', 'Close')
  await openLink('History tab')
  vi.setSystemTime(new Date('2026-12-20T08:00:00'))
  await openLink('Add entry')
  expect(input('Amount').value).toBe('18')
  expect(isPressed('Food')).toBe(true)
  await tap('Save')
  expect(saved()[0]?.date).toBe('2026-12-20')
})

test('every field is on the screen, without a sheet', async () => {
  await openAdd()
  for (const label of ['Amount', 'Merchant', 'Via', 'Date', 'Note', 'Currency']) {
    expect(input(label)).toBeTruthy()
  }
  expect(screen.getByRole('group', { name: 'Payment method' })).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('the amount takes only digits and the decimals of the currency', async () => {
  await openAdd()
  await fill('Amount', '00012a,555')
  expect(input('Amount').value).toBe('12.55')
  await fill('Currency', 'other')
  await fill('Currency code', 'JPY')
  await fill('Paid in JPY', '1500.5')
  expect(input('Paid in JPY').value).toBe('1500')
})

test('shows the month total before and after the typed amount', async () => {
  await openAdd([entry({ amount: 125000, amountInMain: 125000, date: '2026-12-02' })])
  const total = () => screen.getByText(/^December/).textContent
  expect(total()).toBe('December · 1,250 EGP spent')
  await fill('Amount', '150')
  expect(total()).toBe('December · from 1,250 →  to 1,400 EGP spent')
})

test('an error shows next to the amount until it changes', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '0')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Amount must be more than zero')
  expect(input('Amount').getAttribute('aria-invalid')).toBe('true')
  await fill('Amount', '5')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(saved()).toHaveLength(0)
})

test('a hidden category is never filled in from a merchant', async () => {
  const { saved } = await openAdd([entry({ merchant: 'Kiosk', categoryId: 'old' })])
  await fill('Amount', '5')
  await tap('Kiosk')
  expect(screen.queryByRole('button', { name: 'Old habit' })).toBeNull()
  await tap('Save')
  expect(saved()[1]).toMatchObject({ merchant: 'Kiosk' })
  expect(saved()[1]).not.toHaveProperty('categoryId')
})

test('changing the currency clears the cost', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '20')
  await fill('Currency', 'USD')
  await fill('Cost in EGP', '980')
  await fill('Currency', 'EUR')
  expect(input('Cost in EGP').value).toBe('')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Enter the cost in EGP')
  expect(saved()).toHaveLength(0)
})

test('a double tap saves once', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '5')
  const save = button('Save')
  fireEvent.click(save)
  fireEvent.click(save)
  await wait()
  expect(saved()).toHaveLength(1)
})

test('keeps everything typed when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { save, saved } = await openAdd()
  save.mockRejectedValueOnce(new Error('Disk is full'))
  await fill('Amount', '45')
  await tap('Food', 'Save')
  expect(screen.getByRole('alert').textContent).toBe('This entry was not saved. Try again.')
  expect(input('Amount').value).toBe('45')
  expect(isPressed('Food')).toBe(true)
  await tap('Save')
  expect(saved()).toHaveLength(1)
})

test('tapping a category again clears it', async () => {
  await openAdd()
  await tap('Food')
  expect(isPressed('Food')).toBe(true)
  await tap('Food')
  expect(isPressed('Food')).toBe(false)
})

test('income has its own categories and no via', async () => {
  const { saved } = await openAdd([lunch])
  await tap('Food', 'Subway')
  fireEvent.click(screen.getByLabelText('Income'))
  await wait()
  expect(screen.queryByRole('button', { name: 'Food' })).toBeNull()
  expect(screen.getByLabelText('From')).toBeTruthy()
  expect(screen.queryByLabelText('Via')).toBeNull()
  await fill('Amount', '9')
  await tap('Save')
  const income = saved().find(({ type }) => type === 'income')
  expect(income).toBeDefined()
  expect(income).not.toHaveProperty('categoryId')
  expect(income).not.toHaveProperty('via')
})

test('a known merchant fills in its last category and via', async () => {
  const { saved } = await openAdd([lunch])
  await fill('Amount', '185')
  await tap('Subway')
  expect(input('Via').value).toBe('Talabat')
  await tap('Save')
  expect(saved()[1]).toMatchObject({ merchant: 'Subway', via: 'Talabat', categoryId: 'food' })
})

test('a merchant never replaces what the user chose', async () => {
  await openAdd([lunch])
  await tap('Fun')
  await fill('Via', 'Elmenus')
  await tap('Subway')
  expect(input('Via').value).toBe('Elmenus')
  expect(isPressed('Fun')).toBe(true)
})

test('filled-in values follow the merchant when it changes', async () => {
  await openAdd([lunch])
  await tap('Subway')
  await fill('Merchant', 'Somewhere new')
  expect(input('Via').value).toBe('')
  expect(isPressed('Food')).toBe(false)
})

test('another currency needs its cost in the main currency', async () => {
  const { saved } = await openAdd()
  await fill('Currency', 'USD')
  await fill('Paid in USD', '20')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('Enter the cost in EGP')
  await fill('Cost in EGP', '980')
  await tap('Save')
  expect(saved()[0]).toMatchObject({ amount: 2000, currency: 'USD', amountInMain: 98000 })
})

test('refuses decimals the currency does not have', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '12.5')
  await fill('Currency', 'other')
  await fill('Currency code', 'jpy')
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe('JPY amounts have no decimals')
  expect(saved()).toHaveLength(0)
})

test.each([
  ['US', 'Enter a three-letter currency code'],
  ['ZZZ', 'Currency is not valid'],
])('shows the error next to the currency when its code is %s', async (code, message) => {
  const { saved } = await openAdd()
  await fill('Amount', '12')
  await fill('Currency', 'other')
  await fill('Currency code', code)
  await tap('Save')
  expect(screen.getByRole('alert').textContent).toBe(message)
  expect(saved()).toHaveLength(0)
})

test('uses the new day after midnight, unless a date was picked', async () => {
  const { saved } = await openAdd()
  await fill('Amount', '1')
  vi.setSystemTime(new Date('2026-12-20T08:00:00'))
  await tap('Save')
  await openLink('Add entry')
  await fill('Date', '2026-12-15')
  await fill('Amount', '2')
  await tap('Save')
  expect(saved().map(({ date }) => date)).toEqual(['2026-12-20', '2026-12-15'])
})
