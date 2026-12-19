import type { ReactNode } from 'react'
import { cx } from './cx'

type ListRowProps = {
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  /** Must not hold a button or link, because the whole row is a button. */
  trailing?: ReactNode
  onClick: () => void
  /** Set to false when something else already ties the rows together. */
  divided?: boolean | undefined
}

// The row reaches slightly past its container, so the pressed background has some air.
const layout =
  'relative -mx-2 flex min-h-14 w-[calc(100%+--spacing(4))] items-center gap-3 rounded-control px-2 py-2 text-left'

// A thin line above every row but the first. Each row sits in an <li>.
const divider =
  'before:absolute before:inset-x-2 before:top-0 before:hidden before:border-t before:border-line [li:not(:first-child)>&]:before:block'

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  divided = true,
}: ListRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        layout,
        divided && divider,
        'touch-manipulation transition-colors duration-150 hover:bg-sunken active:bg-line',
      )}
    >
      {leading ? <span className="flex shrink-0 items-center">{leading}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium">{title}</span>
        {subtitle ? (
          <span className="block truncate text-caption text-muted">{subtitle}</span>
        ) : null}
      </span>
      {trailing ? <span className="flex max-w-3/4 shrink-0 items-center">{trailing}</span> : null}
    </button>
  )
}
