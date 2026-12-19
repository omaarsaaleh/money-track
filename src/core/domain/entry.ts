export type EntryType = 'spending' | 'income'

export type Entry = {
  id: string
  type: EntryType
  /** Whole number in the currency's smallest unit: 125.50 EGP is 12550. */
  amount: number
  currency: string
  /** Cost in the main currency's smallest unit. Used for all totals. */
  amountInMain: number
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  categoryId?: string
  merchant?: string
  via?: string
  paymentMethodId?: string
  note?: string
  refundedAt?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string
}

/** Not deleted. Refunded entries are visible. */
export function isVisible(entry: Entry): boolean {
  return entry.deletedAt === undefined
}

/** A copy of the entry without one optional field. */
export function without(entry: Entry, field: 'deletedAt' | 'refundedAt' | 'categoryId'): Entry {
  const copy = { ...entry }
  delete copy[field]
  return copy
}

export function countsTowardTotals(entry: Entry): boolean {
  return entry.deletedAt === undefined && entry.refundedAt === undefined
}
