// @vitest-environment jsdom
import { StrictMode, useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Sheet } from './Sheet'

// jsdom has no modal dialogs. This covers opening, closing and returning focus.
beforeEach(() => {
  let opener: Element | null = null
  HTMLDialogElement.prototype.showModal = function () {
    if (this.open) throw new Error('The dialog is already open.')
    opener = document.activeElement
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.removeAttribute('open')
    if (opener instanceof HTMLElement) opener.focus()
    setTimeout(() => this.dispatchEvent(new Event('close')))
  }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function Page({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Filter
      </button>
      <Sheet
        open={open}
        onClose={() => {
          onClose()
          setOpen(false)
        }}
        title="Filters"
        footer={<button type="button">Apply</button>}
      >
        {open ? <input aria-label="Merchant" /> : null}
      </Sheet>
    </>
  )
}

const openSheet = () => userEvent.click(screen.getByRole('button', { name: 'Filter' }))
const dialog = () => screen.getByRole<HTMLDialogElement>('dialog')

test('opens with its title, content and footer, and focuses the title', async () => {
  render(<Page />)
  expect(screen.queryByRole('dialog')).toBeNull()
  await openSheet()
  expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy()
  expect(screen.getByLabelText('Merchant')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Apply' })).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Filters' }))
})

test('can start on an input', () => {
  render(
    <Sheet open onClose={() => {}} title="New category">
      <input aria-label="Name" data-autofocus />
    </Sheet>,
  )
  expect(document.activeElement).toBe(screen.getByLabelText('Name'))
})

test('the close button closes it and returns focus', async () => {
  render(<Page />)
  await openSheet()
  await userEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Filter' }))
})

test('Escape closes it through onClose', async () => {
  const onClose = vi.fn()
  render(<Page onClose={onClose} />)
  await openSheet()
  // The browser turns Escape into a cancel event.
  const cancel = new Event('cancel', { cancelable: true })
  act(() => void dialog().dispatchEvent(cancel))
  expect(cancel.defaultPrevented).toBe(true)
  expect(onClose).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('cancelling a file picker inside does not close it', async () => {
  const onClose = vi.fn()
  render(<Page onClose={onClose} />)
  await openSheet()
  act(() => {
    screen.getByLabelText('Merchant').dispatchEvent(new Event('cancel', { bubbles: true }))
  })
  expect(onClose).not.toHaveBeenCalled()
})

test('a tap on the backdrop closes it, a tap or drag from inside does not', async () => {
  const onClose = vi.fn()
  render(<Page onClose={onClose} />)
  await openSheet()

  await userEvent.click(screen.getByLabelText('Merchant'))
  fireEvent.pointerDown(screen.getByLabelText('Merchant'))
  fireEvent.click(dialog())
  expect(onClose).not.toHaveBeenCalled()

  await userEvent.click(dialog())
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('keeps its content while closing, then removes it', () => {
  vi.useFakeTimers()
  render(<Page />)
  fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(screen.getByLabelText('Merchant')).toBeTruthy()
  act(() => void vi.advanceTimersByTime(400))
  expect(screen.queryByLabelText('Merchant')).toBeNull()
})

test('blocks taps on the page just after closing, so a double tap does nothing more', () => {
  vi.useFakeTimers()
  const { container } = render(<Page />)
  const shield = () => container.querySelector('.fixed.inset-0')
  fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
  expect(shield()).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(shield()).not.toBeNull()
  act(() => void vi.advanceTimersByTime(400))
  expect(shield()).toBeNull()
})

test('starts fresh when reopened, even right away', async () => {
  render(<Page />)
  await openSheet()
  await userEvent.type(screen.getByLabelText('Merchant'), 'Subway')
  await userEvent.click(screen.getByRole('button', { name: 'Close' }))
  await openSheet()
  expect(screen.getByLabelText<HTMLInputElement>('Merchant').value).toBe('')
})

test('stops the page behind from scrolling, also when removed while open', () => {
  const { unmount } = render(
    <Sheet open onClose={() => {}} title="Edit">
      Form
    </Sheet>,
  )
  expect(document.documentElement.style.overflow).toBe('hidden')
  unmount()
  expect(document.documentElement.style.overflow).toBe('')
})

test('stays open in strict mode', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  render(
    <StrictMode>
      <Sheet open onClose={onClose} title="Edit">
        Form
      </Sheet>
    </StrictMode>,
  )
  act(() => void vi.runAllTimers())
  expect(onClose).not.toHaveBeenCalled()
  expect(dialog().open).toBe(true)
})
