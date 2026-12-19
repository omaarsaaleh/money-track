/** The part of the screen that stays when every row is gone. */
export const LIST_ID = 'history-list'

/**
 * Call before a row disappears. Returns a function that moves the focus to the row after it,
 * or else the one before it, so keyboard and screen reader users keep their place.
 */
export function rememberNeighbor(entryId: string): () => void {
  const rows = [...document.querySelectorAll<HTMLElement>(`#${LIST_ID} [data-entry]`)]
  const index = rows.findIndex((row) => row.dataset.entry === entryId)
  const neighbor = (rows[index + 1] ?? rows[index - 1])?.querySelector('button')

  return () => {
    const target = neighbor?.isConnected ? neighbor : document.getElementById(LIST_ID)
    target?.focus({ preventScroll: true })
  }
}
