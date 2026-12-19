// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { NumberPad } from './NumberPad'

afterEach(cleanup)

function Form({ start = '', decimals = 2 }: { start?: string; decimals?: number }) {
  const [value, setValue] = useState(start)
  return (
    <>
      <output>{value}</output>
      <input aria-label="Note" />
      <button type="button">Save</button>
      <NumberPad value={value} onChange={setValue} decimals={decimals} />
    </>
  )
}

const shown = () => screen.getByRole('status').textContent

async function tap(...names: string[]) {
  for (const name of names) await userEvent.click(screen.getByRole('button', { name }))
}

test('types an amount by tapping', async () => {
  render(<Form />)
  await tap('1', '2', 'Decimal point', '5', '0')
  expect(shown()).toBe('12.50')
})

test('refuses more decimals than the currency has', async () => {
  render(<Form decimals={3} />)
  await tap('1', 'Decimal point', '2', '3', '4', '5')
  expect(shown()).toBe('1.234')
})

test('has no decimal point when the currency has no decimals', async () => {
  render(<Form decimals={0} />)
  expect(screen.queryByRole('button', { name: 'Decimal point' })).toBeNull()
  await userEvent.keyboard('5.5')
  expect(shown()).toBe('55')
})

test('avoids leading zeros', async () => {
  render(<Form />)
  await tap('0', '0', '7')
  expect(shown()).toBe('7')
})

test('a decimal point first gives "0."', async () => {
  render(<Form />)
  await tap('Decimal point', 'Decimal point', '5')
  expect(shown()).toBe('0.5')
})

test('deletes the last digit and does nothing when empty', async () => {
  render(<Form start="12" />)
  await tap('Delete last digit')
  expect(shown()).toBe('1')
  await tap('Delete last digit', 'Delete last digit')
  expect(shown()).toBe('')
})

test('stops at 12 whole digits', async () => {
  render(<Form start="123456789012" />)
  await tap('3')
  expect(shown()).toBe('123456789012')
})

test('works from a hardware keyboard, also after tapping a key', async () => {
  render(<Form />)
  await userEvent.keyboard('12,5')
  await tap('0')
  await userEvent.keyboard('{Backspace}9')
  expect(shown()).toBe('12.59')
})

test('Enter on a focused key types it once', async () => {
  render(<Form />)
  screen.getByRole('button', { name: '4' }).focus()
  await userEvent.keyboard('{Enter}')
  expect(shown()).toBe('4')
})

test('leaves typing in inputs, other buttons and shortcuts alone', async () => {
  render(<Form />)
  await userEvent.type(screen.getByLabelText('Note'), '42')
  expect(screen.getByLabelText<HTMLInputElement>('Note').value).toBe('42')
  await tap('Save')
  await userEvent.keyboard('7')
  await userEvent.click(document.body)
  await userEvent.keyboard('{Control>}1{/Control}')
  expect(shown()).toBe('')
})

test('ignores the keyboard while a dialog is open in front of it', async () => {
  render(
    <>
      <Form />
      <dialog open>Filters</dialog>
    </>,
  )
  await userEvent.keyboard('5')
  expect(shown()).toBe('')
})

test('works from the keyboard inside a dialog', async () => {
  render(
    <dialog open>
      <Form />
    </dialog>,
  )
  await userEvent.keyboard('5')
  expect(shown()).toBe('5')
})
