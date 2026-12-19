import type { Period } from '../../../core/domain/month'
import { formatAmount, formatDayShort, formatMonth } from '../../hooks'

type Comparison = {
  /** Spending up to the same point as `previousSpent`. */
  spent: number
  previousSpent: number
  comparedWith: Period
  isCurrentMonth: boolean
  /** With filters on, there may have been other spending. */
  isFiltered: boolean
  currency: string
  today: string
}

/** One plain sentence about the previous month, such as "1,280 more than by 19 Nov". */
export function describeComparison({
  spent,
  previousSpent,
  comparedWith,
  isCurrentMonth,
  isFiltered,
  currency,
  today,
}: Comparison): string {
  const day = formatDayShort(comparedWith.end, today)
  if (previousSpent === 0) {
    if (isFiltered) return `Nothing matching ${isCurrentMonth ? `by ${day}` : 'the month before'}`
    return isCurrentMonth ? `Nothing spent last month by ${day}` : 'Nothing spent the month before'
  }

  const point = isCurrentMonth ? `by ${day}` : formatMonth(comparedWith, today)
  if (spent === previousSpent) return `The same as ${point}`

  const difference = formatAmount(Math.abs(spent - previousSpent), currency)
  return `${difference} ${spent > previousSpent ? 'more' : 'less'} than ${point}`
}

/** Explains a month total that is higher than the spending up to today. */
export function describeLater(
  spent: number,
  spentToCompare: number,
  currency: string,
): string | undefined {
  if (spent === spentToCompare) return undefined
  return `Includes ${formatAmount(spent - spentToCompare, currency)} dated later`
}
