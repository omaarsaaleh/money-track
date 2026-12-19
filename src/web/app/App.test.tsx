// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createServices } from '../hooks/services'
import { addFakeDialogs, anEntry, createMemoryStorage } from '../testing'
import { App } from './App'

beforeEach(() => {
  addFakeDialogs()
  window.location.hash = '#/'
  // Newer browsers return a promise here. React must not mistake it for a cleanup function.
  vi.stubGlobal('scrollTo', () => Promise.resolve())
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('opens on Add and moves between every screen', async () => {
  const user = userEvent.setup()
  render(<App services={createServices(createMemoryStorage([anEntry({ merchant: 'Subway' })]))} />)
  expect(await screen.findByRole('heading', { level: 1, name: 'Add entry' })).toBeTruthy()

  await user.click(screen.getByRole('link', { name: 'History' }))
  await user.click(await screen.findByRole('button', { name: /Subway/ }))
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Edit entry' })).toBeTruthy()

  await user.click(screen.getByRole('link', { name: 'Overview' }))
  await user.click(await screen.findByRole('button', { name: 'Settings' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
})

it('starts each screen at the top', async () => {
  const scrollTo = vi.fn()
  vi.stubGlobal('scrollTo', scrollTo)
  const user = userEvent.setup()
  render(<App services={createServices(createMemoryStorage())} />)
  await screen.findByRole('heading', { level: 1 })
  scrollTo.mockClear()
  await user.click(screen.getByRole('link', { name: 'Overview' }))
  expect(scrollTo).toHaveBeenCalledWith(0, 0)
})

it('says so when the saved data cannot be read', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const storage = createMemoryStorage()
  storage.entries.watch = (_, onError) => {
    onError(new Error('Broken'))
    return () => {}
  }
  render(<App services={createServices(storage)} />)
  expect(await screen.findByText('Your entries could not be read')).toBeTruthy()
})
