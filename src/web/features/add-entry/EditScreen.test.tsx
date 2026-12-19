// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { addFakeDialogs } from '../../testing'
import { entry, openScreen } from './testing'

beforeEach(addFakeDialogs)
afterEach(cleanup)

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const tap = (name: string | RegExp) => fireEvent.click(button(name))

const full = entry({
  categoryId: 'old',
  merchant: 'Claude',
  via: 'App Store',
  paymentMethodId: 'cheque',
  note: 'Yearly',
  amount: 2050,
  currency: 'USD',
  amountInMain: 98000,
  refundedAt: '2026-12-02T10:00:00.000Z',
})

test('saving without changes keeps every field, also hidden ones', async () => {
  const { saved } = await openScreen(['/', '/history', '/history/one'], [full])
  expect(button('Old habit').getAttribute('aria-pressed')).toBe('true')
  tap(/^Details/)
  expect(button('Cheque').getAttribute('aria-pressed')).toBe('true')
  tap('Done')
  tap('Save changes')
  await waitFor(() => expect(saved()[0]?.updatedAt).not.toBe(full.updatedAt))
  expect(saved()).toEqual([{ ...full, updatedAt: saved()[0]?.updatedAt }])
})

test('saves a new amount and goes back', async () => {
  const { saved } = await openScreen(['/history', '/history/one'], [entry()])
  tap('Delete last digit')
  tap('Save changes')
  expect(await screen.findByText('History screen')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Changes saved')
  expect(saved()[0]).toMatchObject({ amount: 1800, amountInMain: 1800, date: '2026-12-01' })
})

test('Back goes straight back without changes, also when opened from a link', async () => {
  await openScreen(['/history/one'], [full])
  tap('Old habit')
  tap('Old habit')
  tap('Back')
  expect(await screen.findByText('History screen')).toBeTruthy()
})

test('Back asks before it discards changes', async () => {
  const { saved } = await openScreen(['/history', '/history/one'], [entry()])
  tap('Delete last digit')
  tap('Back')
  expect(screen.queryByText('History screen')).toBeNull()
  tap('Keep editing')
  expect(screen.getByText('Amount').parentElement?.textContent).toBe('Amount 18 EGP')
  tap('Back')
  tap('Discard changes')
  expect(await screen.findByText('History screen')).toBeTruthy()
  expect(saved()).toEqual([entry()])
})

const lunch = entry({ id: 'lunch', merchant: 'Subway', categoryId: 'food', via: 'Talabat' })

test('a new merchant never fills in the empty fields of a saved entry', async () => {
  const { saved } = await openScreen(['/history', '/history/one'], [entry(), lunch])
  tap(/^Details/)
  tap('Subway')
  expect(screen.getByLabelText<HTMLInputElement>('Via').value).toBe('')
  tap('Done')
  expect(button('Food').getAttribute('aria-pressed')).toBe('false')
  tap('Save changes')
  await screen.findByText('History screen')
  const edited = saved().find(({ id }) => id === 'one')
  expect(edited?.merchant).toBe('Subway')
  expect(edited).not.toHaveProperty('via')
  expect(edited).not.toHaveProperty('categoryId')
})

test('a category cleared from a saved entry stays cleared when the merchant changes', async () => {
  await openScreen(['/history/one'], [entry({ categoryId: 'fun', merchant: 'Cafe' }), lunch])
  tap('Fun')
  tap(/^Details/)
  fireEvent.change(screen.getByLabelText('Merchant'), { target: { value: 'Subway' } })
  expect(button('Food').getAttribute('aria-pressed')).toBe('false')
})

test('asks to check the cost after changing only the amount, and still saves', async () => {
  const { saved } = await openScreen(['/history', '/history/one'], [full])
  for (let i = 0; i < 3; i++) tap('Delete last digit')
  expect(button(/^Check the cost in EGP/)).toBeTruthy()
  tap('Save changes')
  await screen.findByText('History screen')
  expect(saved()[0]).toMatchObject({ amount: 2000, amountInMain: 98000 })
})

test('the hint goes away once the cost is changed', async () => {
  await openScreen(['/history/one'], [full])
  tap('Delete last digit')
  tap(/^Check the cost in EGP/)
  tap('Delete last digit')
  expect(button(/^Cost in EGP/)).toBeTruthy()
})

test('a hidden category can be cleared and picked again', async () => {
  await openScreen(['/history/one'], [full])
  tap('Old habit')
  expect(button('Old habit').getAttribute('aria-pressed')).toBe('false')
  tap('Old habit')
  expect(button('Old habit').getAttribute('aria-pressed')).toBe('true')
})

test('explains when the entry does not exist or was deleted', async () => {
  await openScreen(['/history/one'], [entry({ deletedAt: '2026-12-02T10:00:00.000Z' })])
  expect(screen.getByText('This entry is not here')).toBeTruthy()
  tap('Go to History')
  expect(await screen.findByText('History screen')).toBeTruthy()
})
