// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Field } from './Field'
import { TextInput } from './TextInput'

afterEach(cleanup)

test('connects the label, hint and error to the input', () => {
  render(
    <Field label="Amount" hint="In EGP" error="Enter an amount">
      {(props) => <TextInput {...props} />}
    </Field>,
  )
  const input = screen.getByLabelText('Amount')
  const described = input
    .getAttribute('aria-describedby')
    ?.split(' ')
    .map((id) => document.getElementById(id)?.textContent)
  expect(described).toEqual(['In EGP', 'Enter an amount'])
  expect(input.getAttribute('aria-invalid')).toBe('true')
})

test('is not marked invalid without an error', () => {
  render(<Field label="Note">{(props) => <TextInput {...props} />}</Field>)
  const input = screen.getByLabelText('Note')
  expect(input.hasAttribute('aria-invalid')).toBe(false)
  expect(input.hasAttribute('aria-describedby')).toBe(false)
})
