import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Entry } from '../../core/domain/entry'
import { newestFirst } from '../../core/domain/filters'
import type { Settings } from '../../core/domain/settings'
import { useServices } from './services'

export type Data = { entries: Entry[]; settings: Settings }

const DataContext = createContext<Data | null>(null)

/**
 * Loads everything once and keeps it up to date, so screens can read it without waiting.
 * One person's entries stay small enough to hold in memory.
 */
export function DataProvider(props: {
  loading: ReactNode
  failed: ReactNode
  children: ReactNode
}) {
  const { storage } = useServices()
  const [entries, setEntries] = useState<Entry[]>()
  const [settings, setSettings] = useState<Settings>()
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    const onError = (error: unknown) => {
      console.error(error)
      setHasFailed(true)
    }
    const stopEntries = storage.entries.watch(
      // Sorted once here, which leaves the sorting in each filter almost nothing to do.
      (stored) => setEntries([...stored].sort(newestFirst)),
      onError,
    )
    const stopSettings = storage.settings.watch(setSettings, onError)
    return () => {
      stopEntries()
      stopSettings()
    }
  }, [storage])

  const data = useMemo(
    () => (entries && settings ? { entries, settings } : null),
    [entries, settings],
  )

  // A failure after loading keeps the screen, so nothing the user typed is lost.
  if (!data) return hasFailed ? props.failed : props.loading
  return <DataContext value={data}>{props.children}</DataContext>
}

/** Every entry, including deleted ones. Screens use `useEntries` instead. */
export function useData(): Data {
  const data = useContext(DataContext)
  if (!data) throw new Error('useData must be used inside DataProvider')
  return data
}
