import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import type { Settings } from '../core/domain/settings'
import type { DataStorage } from '../core/storage/repository'
import { createMemoryStorage } from '../core/storage/memory'
import { anEntry } from '../core/testing'
import { DataProvider } from './hooks/data'
import { createServices, ServicesProvider } from './hooks/services'
import { ToastProvider } from './ui'

/** Shared by the tests of every screen, so each one does not need its own fake storage. */
export { anEntry, createMemoryStorage }

/** Valid settings for tests. Pass only the fields the test is about. */
export function sampleSettings(fields: Partial<Settings> = {}): Settings {
  return {
    mainCurrency: 'EGP',
    monthStartDay: 1,
    categories: [
      { id: 'food', type: 'spending', name: 'Food', hidden: false },
      { id: 'salary', type: 'income', name: 'Salary', hidden: false },
    ],
    paymentMethods: [{ id: 'card', name: 'Card', hidden: false }],
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...fields,
  }
}

type TestAppProps = {
  storage: DataStorage
  /** Pages opened so far, the current one last. */
  paths: string[]
  children: ReactNode
}

/** Everything a screen needs around it. Real services, on top of `storage`. */
export function TestApp({ storage, paths, children }: TestAppProps) {
  return (
    <ServicesProvider services={createServices(storage)}>
      <DataProvider loading={null} failed="Failed to load">
        <MemoryRouter initialEntries={paths}>
          <ToastProvider>{children}</ToastProvider>
        </MemoryRouter>
      </DataProvider>
    </ServicesProvider>
  )
}

/** jsdom has no modal dialogs, which Sheet is built on. */
export function addFakeDialogs() {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
}
