import {
  formatAmount,
  formatMonth,
  formatMonthShort,
  useToday,
  type MonthInSeries,
} from '../../hooks'
import { Amount, Card } from '../../ui'
import { cx } from '../../ui/cx'

// At least 3:1 against the page, and clearly apart from the spending bars.
const INCOME_COLOR = 'bg-income/80 dark:bg-income/55'

type MonthsCardProps = {
  months: MonthInSeries[]
  /** How many months ago the chosen month was. */
  selected: number
  onSelect: (monthsBack: number) => void
  currency: string
}

/** A bar chart made of buttons. Each one tells screen readers its month and both amounts. */
export function MonthsCard({ months, selected, onSelect, currency }: MonthsCardProps) {
  const today = useToday()
  const highest = Math.max(...months.flatMap(({ summary }) => [summary.spent, summary.income]))
  const chosen = months.find(({ monthsBack }) => monthsBack === selected)

  return (
    <Card title="Month by month">
      {chosen ? (
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          <KeyFigure
            label="Spent"
            color="bg-ink"
            amount={formatAmount(chosen.summary.spent, currency)}
          />
          <KeyFigure
            label="Income"
            color={INCOME_COLOR}
            amount={formatAmount(chosen.summary.income, currency)}
          />
        </dl>
      ) : null}
      <div role="group" aria-label="Choose a month" className="-mx-2 mt-3 grid grid-cols-6">
        {months.map(({ period, summary, monthsBack }) => {
          const isSelected = monthsBack === selected
          return (
            <button
              key={period.start}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${formatMonth(period, today)}: spent ${formatAmount(summary.spent, currency)}, income ${formatAmount(summary.income, currency)}`}
              onClick={() => onSelect(monthsBack)}
              className="touch-manipulation rounded-control pt-2 transition-colors duration-150 hover:bg-sunken active:bg-line"
            >
              <span className="flex h-32 items-end justify-center gap-0.5 border-b border-line">
                <Bar amount={summary.spent} highest={highest} color="bg-ink" />
                <Bar amount={summary.income} highest={highest} color={INCOME_COLOR} />
              </span>
              <span
                className={cx(
                  'block py-2 text-caption',
                  isSelected ? 'font-semibold text-accent-ink' : 'text-muted',
                )}
              >
                {formatMonthShort(period)}
              </span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

/** Keeps its place when empty, so spending is always on the left. */
function Bar({ amount, highest, color }: { amount: number; highest: number; color: string }) {
  return (
    <span
      className={cx('w-3', color, amount > 0 && 'min-h-0.5')}
      style={{ height: amount > 0 ? `${((amount / highest) * 100).toFixed(1)}%` : 0 }}
    />
  )
}

function KeyFigure({ label, color, amount }: { label: string; color: string; amount: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <dt className="flex items-center gap-1.5 text-label text-muted">
        <span aria-hidden="true" className={cx('size-2.5', color)} />
        {label}
      </dt>
      <dd>
        <Amount text={amount} />
      </dd>
    </div>
  )
}
