import { memo, useId } from 'react'
import type { Day } from '../../../core/domain/days'
import type { Entry } from '../../../core/domain/entry'
import { formatAmount, formatDay, useCategoryLookup, useSettings, useToday } from '../../hooks'
import { EntryRow } from './EntryRow'
import { Trace } from './Trace'

type DayCardProps = {
  day: Day
  /** The highest spending in the whole list. */
  highest: number
  onSelect: (entry: Entry) => void
}

/** Remembered, so showing more days does not draw the earlier ones again. */
export const DayCard = memo(function DayCard({ day, highest, onSelect }: DayCardProps) {
  const { mainCurrency } = useSettings()
  const categoryFor = useCategoryLookup()
  const today = useToday()
  const titleId = useId()
  const { spent } = day.summary

  return (
    <section aria-labelledby={titleId}>
      <div className="relative -mx-4 flex min-h-13 items-end justify-between gap-3 pt-5 pr-4 pb-1.5 pl-22">
        <Trace />
        <h3 id={titleId} className="min-w-0 text-label text-muted">
          {formatDay(day.date, today)}
        </h3>
        {spent > 0 ? (
          <span className="shrink-0 text-label text-muted">
            Spent {formatAmount(spent, mainCurrency)}
          </span>
        ) : null}
      </div>
      <ul>
        {day.entries.map((entry) => (
          <li key={entry.id} data-entry={entry.id}>
            <EntryRow
              entry={entry}
              category={categoryFor(entry.categoryId)}
              mainCurrency={mainCurrency}
              highest={highest}
              onSelect={onSelect}
            />
          </li>
        ))}
      </ul>
    </section>
  )
})
