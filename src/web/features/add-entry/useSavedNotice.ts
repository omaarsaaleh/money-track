import { useEffect, useState } from 'react'
import type { Entry } from '../../../core/domain/entry'
import { formatAmount, useEntryActions } from '../../hooks'
import type { Notice } from './SavedNotice'

const VISIBLE_MS = 10_000

/** The message after saving, with a way to undo it. Goes away by itself. */
export function useSavedNotice() {
  const { deleteEntry } = useEntryActions()
  const [notice, setNotice] = useState<Notice>()

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  function showSaved(entry: Entry) {
    const message = `Saved ${formatAmount(entry.amount, entry.currency)} ${entry.currency}`
    setNotice({
      message,
      onUndo: () => {
        // Without the button a second tap does nothing.
        setNotice({ message })
        void undo(entry)
      },
    })
  }

  async function undo(entry: Entry) {
    try {
      await deleteEntry(entry.id)
      setNotice({ message: 'Entry removed' })
    } catch (cause) {
      console.error(cause)
      setNotice({ message: 'Could not undo. The entry is still saved.' })
    }
  }

  return { notice, showSaved, dismiss: () => setNotice(undefined) }
}
