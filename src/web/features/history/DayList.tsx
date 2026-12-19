import { Fragment, useCallback, useLayoutEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Day } from '../../../core/domain/days'
import type { Entry } from '../../../core/domain/entry'
import type { useHistory } from '../../hooks'
import { DayCard } from './DayCard'
import { EntrySheet } from './EntrySheet'
import { firstRows } from './first-rows'
import { forgetPosition, positionFor, savePosition } from './list-position'
import { LoadMore } from './LoadMore'
import { MonthHeading } from './MonthHeading'

const ROWS_PER_STEP = 60

/** The heading of a day is 3.25rem, and each row adds 3.5rem. */
const dayHeight = (day: Day) => 3.25 + day.entries.length * 3.5

type DayListProps = { history: ReturnType<typeof useHistory>; address: string }

/** Shows the newest entries first and adds more as the user scrolls. */
export function DayList({ history, address }: DayListProps) {
  const { days, months, count, highest } = history
  const navigate = useNavigate()
  const [start] = useState(() => positionFor(address))
  const [limit, setLimit] = useState(start?.limit ?? ROWS_PER_STEP)
  const [selected, setSelected] = useState<Entry | null>(null)
  const showMore = useCallback(() => setLimit((current) => current + ROWS_PER_STEP), [])

  useLayoutEffect(() => {
    window.scrollTo(0, start?.scrollY ?? 0)
    forgetPosition()
  }, [start])

  const shown = firstRows(days, limit)
  const hasMore = count > limit

  return (
    <>
      {shown.map((day) => {
        const month = months.get(day.date)
        return (
          <Fragment key={day.date}>
            {month ? <MonthHeading month={month} /> : null}
            {/* The browser skips days that are off screen, using their expected height instead. */}
            <div
              className="-mx-4 px-4 [content-visibility:auto]"
              style={{ containIntrinsicBlockSize: `auto ${dayHeight(day)}rem` }}
            >
              <DayCard day={day} highest={highest} onSelect={setSelected} />
            </div>
          </Fragment>
        )
      })}
      {hasMore ? <LoadMore key={limit} onVisible={showMore} /> : null}
      <EntrySheet
        entry={selected}
        onClose={() => setSelected(null)}
        onEdit={({ id }) => {
          savePosition({ address, limit, scrollY: window.scrollY })
          void navigate(`/history/${id}`)
        }}
      />
    </>
  )
}
