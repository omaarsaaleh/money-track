import { useSyncExternalStore } from 'react'
import { EMPTY_FORM, type EntryForm } from './form'

// Kept outside the screen, so an unfinished entry is still there after a look at another tab.
let draft = EMPTY_FORM
const listeners = new Set<() => void>()

export function useDraft(): EntryForm {
  return useSyncExternalStore(subscribe, () => draft)
}

/** Returns the draft after the change. */
export function updateDraft(change: (form: EntryForm) => EntryForm): EntryForm {
  draft = change(draft)
  listeners.forEach((onChange) => onChange())
  return draft
}

export function clearDraft() {
  updateDraft(() => EMPTY_FORM)
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}
