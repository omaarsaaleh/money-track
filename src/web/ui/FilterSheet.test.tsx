// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addFakeDialogs } from '../testing'
import { FilterSheet } from './FilterSheet'

beforeEach(addFakeDialogs)
afterEach(cleanup)

const merchants = Array.from({ length: 50 }, (_, index) => ({
  value: `m${index + 1}`,
  label: `Merchant ${index + 1}`,
}))

function Page({
  start = null,
  onClear = () => {},
}: {
  start?: string | null
  onClear?: () => void
}) {
  const [merchant, setMerchant] = useState(start)
  const [open, setOpen] = useState(true)
  return (
    <FilterSheet
      open={open}
      onClose={() => setOpen(false)}
      onClear={onClear}
      groups={[
        { label: 'Merchant', options: merchants, value: merchant, onChange: setMerchant },
        { label: 'Via', options: [], value: null, onChange: () => {} },
      ]}
    >
      <p>Dates</p>
    </FilterSheet>
  )
}

const chip = (name: string) => screen.queryByRole('button', { name })
const isPressed = (name: string) => chip(name)?.getAttribute('aria-pressed')
const chipCount = () =>
  within(screen.getByRole('group', { name: 'Merchant' })).getAllByRole('button', {
    name: /^Merchant/,
  }).length

test('chooses an option, and clears it with a second tap', async () => {
  render(<Page />)
  await userEvent.click(screen.getByRole('button', { name: 'Merchant 2' }))
  expect(isPressed('Merchant 2')).toBe('true')
  await userEvent.click(screen.getByRole('button', { name: 'Merchant 2' }))
  expect(isPressed('Merchant 2')).toBe('false')
})

test('shows the first options of a long list until asked for all', async () => {
  render(<Page />)
  expect(chipCount()).toBe(8)
  await userEvent.click(screen.getByRole('button', { name: 'Show all' }))
  expect(chipCount()).toBe(50)
  await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))
  expect(chipCount()).toBe(8)
})

test('always shows the selected option', () => {
  render(<Page start="m40" />)
  expect(chipCount()).toBe(9)
  expect(isPressed('Merchant 40')).toBe('true')
})

test('shows extra filters and leaves out empty groups', () => {
  render(<Page />)
  expect(screen.getByText('Dates')).toBeTruthy()
  expect(screen.queryByRole('group', { name: 'Via' })).toBeNull()
})

test('"Clear all" asks the caller and "Done" closes', async () => {
  const onClear = vi.fn()
  render(<Page onClear={onClear} />)
  await userEvent.click(screen.getByRole('button', { name: 'Clear all' }))
  expect(onClear).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Done' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
