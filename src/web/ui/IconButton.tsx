import type { ComponentProps, ReactNode } from 'react'
import { cx } from './cx'

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> & {
  /** Read by screen readers, since the button only shows an icon. */
  label: string
  /** Shows that what it opens is in use, such as filters. */
  active?: boolean | undefined
  /** `field` matches a text input next to it. */
  variant?: 'plain' | 'field' | undefined
  children: ReactNode
}

export function IconButton({
  label,
  active = false,
  variant = 'plain',
  type = 'button',
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      className={cx(
        'inline-flex shrink-0 touch-manipulation items-center justify-center rounded-control transition-colors duration-150 enabled:active:bg-line disabled:opacity-50',
        variant === 'field' ? 'size-12 bg-sunken' : 'size-11 enabled:hover:bg-sunken',
        active ? 'text-accent-ink' : 'text-ink',
        className,
      )}
    >
      {children}
    </button>
  )
}
