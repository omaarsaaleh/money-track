import { act, render } from '@testing-library/react'
import { Route, Routes, useLocation, useNavigate } from 'react-router'
import type { Entry } from '../../../core/domain/entry'
import { anEntry as baseEntry, createMemoryStorage, sampleSettings, TestApp } from '../../testing'
import HistoryScreen from './HistoryScreen'

let created = 0

/** Newer calls make older entries, so a day keeps the order of the list. */
export function anEntry(fields: Partial<Entry> = {}): Entry {
  created += 1
  const time = new Date(Date.UTC(2026, 0, 1) - created * 1000).toISOString()
  return baseEntry({ id: `entry-${created}`, createdAt: time, updatedAt: time, ...fields })
}

/** Stands in for every other screen. */
function OtherScreen() {
  const navigate = useNavigate()
  return <button onClick={() => void navigate(-1)}>Go back</button>
}

function Address() {
  const { pathname, search } = useLocation()
  return <output data-testid="address">{pathname + search}</output>
}

export async function renderHistory(entries: Entry[], path = '/history') {
  const storage = createMemoryStorage(entries, sampleSettings())
  render(
    <TestApp storage={storage} paths={[path]}>
      <Routes>
        <Route path="/history" element={<HistoryScreen />} />
        <Route path="*" element={<OtherScreen />} />
      </Routes>
      <Address />
    </TestApp>,
  )
  await act(async () => {})
  return storage
}
