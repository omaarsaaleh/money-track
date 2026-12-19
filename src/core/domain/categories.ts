import type { Entry } from './entry'
import type { Category } from './settings'
import { timeAfter } from './timestamps'

export function isDeleted(category: Category): boolean {
  return category.deletedAt !== undefined
}

/** True when `id` names a category that has not been deleted. */
export function isActiveCategory(categories: Category[], id: string): boolean {
  return categories.some((category) => category.id === id && !isDeleted(category))
}

/** Visible entries that use the category. */
export function countEntriesInCategory(entries: Entry[], id: string): number {
  return entries.filter((entry) => entry.categoryId === id && entry.deletedAt === undefined)
    .length
}

/**
 * The entries that use the category, now without it. Deleted entries are included,
 * so undoing a delete cannot bring the category back.
 */
export function clearCategory(entries: Entry[], id: string, now: Date): Entry[] {
  return entries
    .filter((entry) => entry.categoryId === id)
    .map((entry) => ({ ...withoutCategory(entry), updatedAt: timeAfter(entry.updatedAt, now) }))
}

/**
 * Removes deleted categories from the entries. Used when an import brings entries that still
 * use one. `updatedAt` stays, because the result is the same on every device.
 */
export function clearDeletedCategories(entries: Entry[], categories: Category[]): Entry[] {
  const deleted = new Set(categories.filter(isDeleted).map(({ id }) => id))
  return entries.map((entry) =>
    entry.categoryId !== undefined && deleted.has(entry.categoryId)
      ? withoutCategory(entry)
      : entry,
  )
}

function withoutCategory(entry: Entry): Entry {
  const copy = { ...entry }
  delete copy.categoryId
  return copy
}
