// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ToastProvider, useToast } from './Toast'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const undo = vi.fn()

function Page() {
  const toast = useToast()
  return (
    <>
      <button
        type="button"
        onClick={() =>
          toast({
            message: 'Entry deleted',
            action: {
              label: 'Undo',
              onClick: () => {
                undo()
                toast({ message: 'Entry restored' })
              },
            },
          })
        }
      >
        Delete
      </button>
      <button type="button" onClick={() => toast({ message: 'Saved' })}>
        Save
      </button>
    </>
  )
}

const show = () =>
  render(
    <ToastProvider>
      <Page />
    </ToastProvider>,
  )
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const message = () => screen.getByRole('status').textContent

test('announces the message in a region that was already there', () => {
  show()
  const region = screen.getByRole('status')
  expect(region.textContent).toBe('')
  click('Save')
  expect(region.textContent).toBe('Saved')
})

test('goes away after 6 seconds', () => {
  show()
  click('Save')
  wait(5900)
  expect(message()).toBe('Saved')
  wait(200)
  expect(message()).toBe('')
})

test('a new message replaces the old one and gets its full time', () => {
  show()
  click('Delete')
  wait(5000)
  click('Save')
  wait(5000)
  expect(message()).toBe('Saved')
  wait(1100)
  expect(message()).toBe('')
})

test('the action runs once and can show its own message', () => {
  show()
  click('Delete')
  click('Undo')
  expect(undo).toHaveBeenCalledTimes(1)
  expect(message()).toBe('Entry restored')
  wait(6100)
  expect(message()).toBe('')
})

test('waits while the action has focus', () => {
  show()
  click('Delete')
  act(() => screen.getByRole('button', { name: 'Undo' }).focus())
  wait(20000)
  expect(message()).toContain('Entry deleted')
  act(() => screen.getByRole('button', { name: 'Undo' }).blur())
  wait(6100)
  expect(message()).toBe('')
})
