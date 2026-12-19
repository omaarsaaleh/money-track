import { render } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import type { Entry } from '../../../core/domain/entry'
import type { Settings } from '../../../core/domain/settings'
import { anEntry, createMemoryStorage, sampleSettings, TestApp } from '../../testing'
import SettingsScreen from './SettingsScreen'

const SETTINGS = sampleSettings({
  categories: [
    { id: 'food', type: 'spending', name: 'Food', hidden: false },
    { id: 'taxi', type: 'spending', name: 'Taxi', hidden: true },
    { id: 'salary', type: 'income', name: 'Salary', hidden: false },
  ],
  paymentMethods: [{ id: 'cash', name: 'Cash', hidden: false }],
})

export function sampleEntry(changes: Partial<Entry> = {}): Entry {
  return anEntry({
    id: 'a',
    amount: 12550,
    date: '2026-12-01',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...changes,
  })
}

/** Shows Settings with the real services on top of `storage`. */
export async function renderSettings(entries: Entry[] = [], settings: Partial<Settings> = {}) {
  const storage = createMemoryStorage(entries, { ...SETTINGS, ...settings })
  const view = render(
    <TestApp storage={storage} paths={['/settings']}>
      <Routes>
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/overview" element="The overview" />
      </Routes>
    </TestApp>,
  )
  await view.findByRole('heading', { name: 'Settings' })
  return storage
}
