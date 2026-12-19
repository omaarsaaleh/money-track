import type { Period } from '../../../core/domain/month'
import { formatDay } from '../../hooks'

type Range = { from: string | undefined; to: string | undefined }

/** "This month", "Last month", or the dates themselves. */
export function dateRangeLabel(
  { from, to }: Range,
  months: { current: Period; previous: Period },
  today: string,
): string {
  const isMonth = ({ start, end }: Period) => from === start && to === end
  if (isMonth(months.current)) return 'This month'
  if (isMonth(months.previous)) return 'Last month'
  if (from && to) {
    return from === to
      ? formatDay(from, today)
      : `${formatDay(from, today)} – ${formatDay(to, today)}`
  }
  if (from) return `From ${formatDay(from, today)}`
  return to ? `Until ${formatDay(to, today)}` : ''
}
