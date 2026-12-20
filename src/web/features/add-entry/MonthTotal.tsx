import { useMemo } from 'react'
import {
  formatAmount,
  formatMonth,
  parseAmount,
  useMonthAround,
  useSettings,
  useToday,
} from '../../hooks'
import type { EntryForm } from './form'

type MonthTotalProps = {
  form: EntryForm
  /** The day of the entry. */
  date: string
  /** The entry being edited, which the typed amount takes the place of. */
  exceptId: string | undefined
}

/**
 * "December · 1,250 → 1,400 EGP spent": the month's total spent, and where it lands with the
 * typed amount. The new total is orange.
 */
export function MonthTotal({ form, date, exceptId }: MonthTotalProps) {
  const { mainCurrency } = useSettings()
  const today = useToday()
  const { period, spent } = useMonthAround(date, exceptId, typedSpending(form, mainCurrency))
  const month = useMemo(() => formatMonth(period, today), [period, today])
  const before = formatAmount(spent.before, mainCurrency)

  return (
    <p className="truncate text-caption text-muted tabular-nums">
      {month} ·{' '}
      {spent.after === spent.before ? (
        before
      ) : (
        <>
          <span className="sr-only">from </span>
          {before}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> to </span>
          <span className="font-medium text-accent-ink">
            {formatAmount(spent.after, mainCurrency)}
          </span>
        </>
      )}{' '}
      {mainCurrency} spent
    </p>
  )
}

/** In the main currency. 0 for income, and for text that is not an amount yet. */
function typedSpending({ type, amount, cost, currency }: EntryForm, mainCurrency: string): number {
  if (type === 'income') return 0
  const text = currency === undefined ? amount : cost
  return parseAmount(text.replace(/\.$/, ''), mainCurrency) ?? 0
}
