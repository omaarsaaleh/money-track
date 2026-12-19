import { useRef, useState } from 'react'
import { InvalidSettingError } from '../../hooks'

/** Runs one save at a time and keeps the message to show when it fails. */
export function useSave() {
  const isSaving = useRef(false)
  const [error, setError] = useState<string>()

  /** Returns true when it was saved. */
  async function save(action: () => Promise<void>): Promise<boolean> {
    if (isSaving.current) return false
    isSaving.current = true
    setError(undefined)
    try {
      await action()
      return true
    } catch (cause) {
      if (cause instanceof InvalidSettingError) {
        setError(cause.message)
      } else {
        console.error(cause)
        setError('This was not saved. Try again.')
      }
      return false
    } finally {
      isSaving.current = false
    }
  }

  return { save, error }
}
