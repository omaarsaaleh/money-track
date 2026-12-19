/** Where the list was when the user left to edit an entry. */
export type ListPosition = { address: string; limit: number; scrollY: number }

let saved: ListPosition | null = null

export function savePosition(position: ListPosition) {
  saved = position
}

export function positionFor(address: string): ListPosition | null {
  return saved?.address === address ? saved : null
}

export function forgetPosition() {
  saved = null
}
