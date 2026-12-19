import type { Summary } from '../../../core/domain/totals'
import { formatAmount, formatEntryCount, useSettings } from '../../hooks'
import { Amount } from '../../ui'

type ResultSummaryProps = { count: number; summary: Summary }

/** What the search and filters found. Refunded entries are counted but not added up. */
export function ResultSummary({ count, summary }: ResultSummaryProps) {
  const { spent, income } = summary
  const { mainCurrency } = useSettings()

  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-label text-muted">
      <p aria-live="polite">{formatEntryCount(count)}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {spent > 0 || income === 0 ? (
          <p>
            Spent <Amount text={formatAmount(spent, mainCurrency)} currency={mainCurrency} />
          </p>
        ) : null}
        {income > 0 ? (
          <p>
            Income{' '}
            <Amount
              text={`+${formatAmount(income, mainCurrency)}`}
              currency={mainCurrency}
              tone="income"
            />
          </p>
        ) : null}
      </div>
    </div>
  )
}
