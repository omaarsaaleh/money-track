import { useState, type PointerEvent } from 'react'
import {
  addDays,
  formatAmount,
  formatDayShort,
  formatMonthShort,
  peakHeight,
  useToday,
  type MonthInSeries,
} from '../../hooks'
import { Card, pulsePath } from '../../ui'

const WIDTH = 390
const LEFT = 54
const STEP = (WIDTH - LEFT - 12) / 30
/** Every month gets the same space. The tallest peak is lower, so it never reaches the month above. */
const ROW = 52
const PEAK = 40
/** The first line. */
const TOP = 44
/** Room under a line that still belongs to it. */
const BELOW = 8

type Point = { month: MonthInSeries; day: number }

type PulseCardProps = {
  months: MonthInSeries[]
  /** How many months ago the chosen month was. */
  selected: number
  currency: string
}

/** A line per month, with a peak for every day that has spending. Touching it reads a day. */
export function PulseCard({ months, selected, currency }: PulseCardProps) {
  const today = useToday()
  const [point, setPoint] = useState<Point>()
  const highest = Math.max(...months.flatMap(({ days }) => days))
  const bottom = TOP + (months.length - 1) * ROW + BELOW
  const baselineOf = (month: MonthInSeries) => TOP + months.indexOf(month) * ROW

  function read(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * WIDTH
    const y = ((event.clientY - box.top) / box.height) * bottom
    // Peaks rise from their line, so a touch belongs to the line just below it.
    const month = months[clamp(Math.ceil((y - TOP - BELOW) / ROW), months.length - 1)]
    if (month) setPoint({ month, day: clamp(Math.round((x - LEFT) / STEP), month.days.length - 1) })
  }

  // The months can change while a day is being read.
  const shown = point && months.includes(point.month) ? point : undefined

  return (
    <Card
      title="Day by day"
      action={
        <span className="text-label text-muted">
          {shown ? (
            <Reading point={shown} currency={currency} today={today} />
          ) : (
            'Touch to read a day'
          )}
        </span>
      }
    >
      <svg
        role="img"
        aria-label="Spending per day for six months, one line per month"
        viewBox={`0 0 ${WIDTH} ${bottom}`}
        className="-mx-4 block w-[calc(100%+--spacing(8))] max-w-none cursor-crosshair touch-pan-y select-none"
        onPointerDown={read}
        onPointerMove={read}
        onPointerLeave={() => setPoint(undefined)}
        onPointerCancel={() => setPoint(undefined)}
      >
        {months.map((month) => {
          const baseline = baselineOf(month)
          const isSelected = month.monthsBack === selected
          const heights = month.days.map((spent) => peakHeight(spent, highest))
          return (
            <g key={month.period.start}>
              <path
                d={pulsePath(heights, { baseline, height: PEAK, left: LEFT, step: STEP })}
                strokeLinejoin="round"
                className={`fill-none ${isSelected ? 'stroke-pulse stroke-[2.5]' : 'stroke-ink stroke-[1.25]'}`}
              />
              <text
                x={16}
                y={baseline}
                className={`text-caption ${isSelected ? 'fill-accent-ink font-semibold' : 'fill-muted'}`}
              >
                {formatMonthShort(month.period)}
              </text>
            </g>
          )
        })}
        {shown ? (
          <circle
            cx={LEFT + shown.day * STEP}
            cy={
              baselineOf(shown.month) - peakHeight(shown.month.days[shown.day] ?? 0, highest) * PEAK
            }
            r={5}
            className="fill-ink stroke-page stroke-2"
          />
        ) : null}
      </svg>
    </Card>
  )
}

type ReadingProps = { point: Point; currency: string; today: string }

function Reading({ point: { month, day }, currency, today }: ReadingProps) {
  const spent = month.days[day] ?? 0
  return (
    <>
      {formatDayShort(addDays(month.period.start, day), today)}{' '}
      <span className="font-medium text-ink">
        {spent > 0 ? `${formatAmount(spent, currency)} ${currency}` : 'nothing spent'}
      </span>
    </>
  )
}

function clamp(value: number, highest: number): number {
  return Math.max(0, Math.min(highest, value))
}
