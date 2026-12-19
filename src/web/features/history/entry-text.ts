import type { Entry } from '../../../core/domain/entry'
import { formatAmount, type CategoryView } from '../../hooks'

export function entryName(entry: Entry, category: CategoryView): string {
  return entry.merchant ?? category.name
}

/** The cost in the main currency, with a "+" for income. */
export function costText(entry: Entry, mainCurrency: string): string {
  const cost = formatAmount(entry.amountInMain, mainCurrency)
  return entry.type === 'income' ? `+${cost}` : cost
}

/** "20 USD" when the entry was paid in another currency. */
export function originalText(entry: Entry, mainCurrency: string): string | undefined {
  if (entry.currency === mainCurrency) return undefined
  return `${formatAmount(entry.amount, entry.currency)} ${entry.currency}`
}
