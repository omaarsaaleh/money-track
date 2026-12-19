import { expect, test } from 'vitest'
import { historyLink } from './historyLink'

const december = { start: '2026-12-01', end: '2026-12-31' }
const paramsOf = (link: string) =>
  Object.fromEntries(new URL(link, 'http://localhost').searchParams)

test('keeps the other filters and replaces the category', () => {
  const current = {
    categoryId: 'bills',
    merchant: 'Subway',
    via: 'Talabat & Co',
    paymentMethodId: 'card',
  }
  expect(paramsOf(historyLink(current, 'spending', 'food', december))).toEqual({
    type: 'spending',
    category: 'food',
    from: '2026-12-01',
    to: '2026-12-31',
    merchant: 'Subway',
    via: 'Talabat & Co',
    payment: 'card',
  })
})

test('keeps a filter for entries without a via', () => {
  const link = historyLink({ via: null }, 'spending', null, december)
  expect(paramsOf(link)).toMatchObject({ via: '-', category: '-' })
})
