import { act, render } from '@testing-library/react'
import { Link, Route, Routes } from 'react-router'
import { vi } from 'vitest'
import type { Entry } from '../../../core/domain/entry'
import { anEntry, createMemoryStorage, sampleSettings, TestApp } from '../../testing'
import AddScreen from './AddScreen'
import { clearDraft } from './draft'
import EditScreen from './EditScreen'

const SETTINGS = sampleSettings({
  categories: [
    { id: 'food', type: 'spending', name: 'Food', hidden: false },
    { id: 'fun', type: 'spending', name: 'Fun', hidden: false },
    { id: 'old', type: 'spending', name: 'Old habit', hidden: true },
    { id: 'salary', type: 'income', name: 'Salary', hidden: false },
  ],
  paymentMethods: [
    { id: 'card', name: 'Card', hidden: false },
    { id: 'cheque', name: 'Cheque', hidden: true },
  ],
})

export function entry(fields: Partial<Entry> = {}): Entry {
  return anEntry({
    id: 'one',
    amount: 18500,
    date: '2026-12-01',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...fields,
  })
}

/** Opens the app at `paths`, the last one on top. Real services, with storage kept in memory. */
export async function openScreen(paths: string[], initial: Entry[] = []) {
  clearDraft()
  const storage = createMemoryStorage(initial, SETTINGS)
  const save = vi.spyOn(storage.entries, 'save')
  let entries = initial
  storage.entries.watch(
    (current) => (entries = current),
    () => {},
  )

  render(
    <TestApp storage={storage} paths={paths}>
      <Link to="/">Home tab</Link>
      <Link to="/add">Add entry</Link>
      <Link to="/history">History tab</Link>
      <Routes>
        <Route path="/" element="Home screen" />
        <Route path="/add" element={<AddScreen />} />
        <Route path="/history" element="History screen" />
        <Route path="/history/:id" element={<EditScreen />} />
      </Routes>
    </TestApp>,
  )
  await act(async () => {})
  return { storage, save, saved: () => entries }
}
