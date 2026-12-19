import { useMemo, type ReactNode } from 'react'
import {
  formatAmount,
  formatMonth,
  parseAmount,
  peakHeight,
  useMonthAround,
  useSettings,
  useToday,
} from '../../hooks'
import { pulsePath } from '../../ui'
import type { EntryForm } from './form'

const WIDTH = 390
const BASELINE = 96
const HEIGHT = 90
const LEFT = 16

type LivePulseProps = {
  form: EntryForm
  /** The day of the entry. */
  date: string
  /** The entry being edited, which the typed amount takes the place of. */
  exceptId: string | undefined
}

/**
 * This month's spending, with the day of the entry rising while its amount is typed. Under the
 * line, the month's total shows where it will land. Only shown when there is room. The line is
 * hidden from screen readers, because it adds nothing to the amount.
 */
export function LivePulse({ form, date, exceptId }: LivePulseProps) {
  const { mainCurrency } = useSettings()
  const today = useToday()
  const typed = typedSpending(form, mainCurrency)
  const { days, day, period, spent: total } = useMonthAround(date, exceptId, typed)
  const month = useMemo(() => formatMonth(period, today), [period, today])
  const others = days.map((spent, index) => (index === day ? 0 : spent))
  const highestOther = Math.max(...others)
  const spent = (days[day] ?? 0) + typed
  const highest = Math.max(highestOther, spent)

  const step = (WIDTH - 2 * LEFT) / (days.length - 1)
  const shape = { baseline: BASELINE, height: HEIGHT, left: LEFT, step }
  const x = LEFT + day * step

  return (
    <div className="hidden min-h-0 flex-1 flex-col gap-1 [@container(min-height:8.5rem)]:flex">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${WIDTH} 100`}
        preserveAspectRatio="none"
        className="-mx-4 min-h-0 w-[calc(100%+--spacing(8))] flex-1 fill-none"
      >
        <path
          d={`M0 ${BASELINE}L${WIDTH} ${BASELINE}`}
          className="stroke-ink stroke-[1.5]"
          vectorEffect="non-scaling-stroke"
        />
        {/* The other days shrink when the typed amount becomes the highest. */}
        <Rising scale={peakHeight(highestOther, highest)}>
          <path
            d={pulsePath(
              others.map((amount) => peakHeight(amount, highestOther)),
              shape,
            )}
            className="stroke-ink stroke-[1.5]"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </Rising>
        <Rising scale={peakHeight(spent, highest)}>
          <path
            d={pulsePath([1], { ...shape, left: x })}
            className="stroke-pulse stroke-[3]"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </Rising>
      </svg>
      <MonthTotal
        month={month}
        before={formatAmount(total.before, mainCurrency)}
        after={total.after === total.before ? undefined : formatAmount(total.after, mainCurrency)}
        currency={mainCurrency}
      />
    </div>
  )
}

type MonthTotalProps = {
  month: string
  before: string
  /** Left out while the typed amount does not change the total. */
  after: string | undefined
  currency: string
}

/** "December · 1,250 → 1,400 EGP spent". The new total is orange, like the peak that rises. */
function MonthTotal({ month, before, after, currency }: MonthTotalProps) {
  return (
    <p className="shrink-0 truncate text-caption text-muted tabular-nums">
      {month} ·{' '}
      {after === undefined ? (
        before
      ) : (
        <>
          <span className="sr-only">from </span>
          {before}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> to </span>
          <span className="font-medium text-accent-ink">{after}</span>
        </>
      )}{' '}
      {currency} spent
    </p>
  )
}

function Rising({ scale, children }: { scale: number; children: ReactNode }) {
  return (
    <g
      className="transition-transform duration-300 ease-out"
      style={{ transform: `scaleY(${scale.toFixed(3)})`, transformOrigin: `0 ${BASELINE}px` }}
    >
      {children}
    </g>
  )
}

/** In the main currency. 0 for income, and for text that is not an amount yet. */
function typedSpending({ type, amount, cost, currency }: EntryForm, mainCurrency: string): number {
  if (type === 'income') return 0
  const text = currency === undefined ? amount : cost
  return parseAmount(text.replace(/\.$/, ''), mainCurrency) ?? 0
}
