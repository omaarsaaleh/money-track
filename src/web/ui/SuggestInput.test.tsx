// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { SuggestInput } from './SuggestInput'

afterEach(cleanup)

const names = ['Talabat', 'Subway', 'Carrefour', 'Uber', 'Metro', 'App Store', 'Subito']

function Form() {
  const [value, setValue] = useState('')
  return <SuggestInput label="Merchant" value={value} onChange={setValue} suggestions={names} />
}

const input = () => screen.getByLabelText<HTMLInputElement>('Merchant')
const chips = () => {
  const group = screen.queryByRole('group', { name: 'Merchant suggestions' })
  return group ? within(group).getAllByRole('button') : []
}
const chipNames = () => chips().map((chip) => chip.textContent)

test('starts with the first five names', () => {
  render(<Form />)
  expect(chipNames()).toEqual(['Talabat', 'Subway', 'Carrefour', 'Uber', 'Metro'])
})

test('matches any part of a name, ignoring case, best matches first', async () => {
  render(<Form />)
  await userEvent.type(input(), 'UB')
  expect(chipNames()).toEqual(['Uber', 'Subway', 'Subito'])
})

test('a tap picks the name and keeps focus in the input', async () => {
  render(<Form />)
  const onBlur = vi.fn()
  input().addEventListener('blur', onBlur)
  await userEvent.type(input(), 'subw')
  await userEvent.click(screen.getByRole('button', { name: 'Subway' }))

  expect(input().value).toBe('Subway')
  expect(onBlur).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(input())
  expect(chips()).toHaveLength(0)
})

test('a tap without typing first does not open the keyboard', async () => {
  render(<Form />)
  await userEvent.click(screen.getByRole('button', { name: 'Uber' }))
  expect(input().value).toBe('Uber')
  expect(document.activeElement).not.toBe(input())
})

test('picking with the keyboard moves focus back to the input', async () => {
  render(<Form />)
  await userEvent.tab()
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  expect(input().value).toBe('Talabat')
  expect(document.activeElement).toBe(input())
})
