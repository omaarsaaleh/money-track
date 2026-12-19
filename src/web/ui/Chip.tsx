import type { ComponentProps } from 'react'
import { cx } from './cx'

type ChipProps = ComponentProps<'button'> & {
  /** Leave out for a chip that is an action and not an on/off choice. */
  selected?: boolean | undefined
  /** A category color. Shows the chip as a colored mark with a word, without a border. */
  color?: string | undefined
}

export function Chip({
  selected,
  color,
  type = 'button',
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      {...props}
      type={type}
      aria-pressed={selected}
      className={cx(
        'relative inline-flex h-11 max-w-full min-w-11 shrink-0 touch-manipulation items-center gap-2 rounded-control text-label transition-colors duration-150 select-none disabled:opacity-50',
        color ? markStyles(selected) : boxStyles(selected),
        className,
      )}
    >
      {color ? (
        <span
          aria-hidden="true"
          className={cx(
            'size-3.5 shrink-0 after:absolute after:inset-x-0 after:bottom-1 after:h-0.75 after:origin-left after:bg-inherit after:transition-[scale] after:duration-200 after:ease-out',
            selected ? 'after:scale-x-100' : 'after:scale-x-0',
          )}
          style={{ backgroundColor: color }}
        />
      ) : null}
      {typeof children === 'string' ? (
        // Invisible bold text keeps the width, so choosing a chip never moves the others.
        <span
          data-text={children}
          className="truncate after:invisible after:block after:h-0 after:font-semibold after:content-[attr(data-text)]"
        >
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  )
}

function markStyles(selected: boolean | undefined): string {
  return selected ? 'font-semibold text-ink' : 'text-ink enabled:active:text-muted'
}

function boxStyles(selected: boolean | undefined): string {
  return selected
    ? 'justify-center border border-ink bg-ink px-4 font-medium text-page'
    : 'justify-center border border-line px-4 text-ink enabled:hover:bg-sunken enabled:active:bg-line'
}
