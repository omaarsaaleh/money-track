import type { MonthTotal } from '../../../core/domain/days'
import { formatAmount, formatMonth, useSettings, useToday } from '../../hooks'

/** Breaks the line between two months. */
export function MonthHeading({ month: { period, spent } }: { month: MonthTotal }) {
  const { mainCurrency } = useSettings()
  const today = useToday()

  return (
    <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line pt-4 pb-2 first:mt-2 first:border-t-0 first:pt-0">
      <h2 className="text-title font-medium">{formatMonth(period, today)}</h2>
      {spent > 0 ? <p className="text-label">Spent {formatAmount(spent, mainCurrency)}</p> : null}
    </div>
  )
}
