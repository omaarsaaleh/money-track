import type { ComponentProps } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant | undefined
  /** Fills the width of its container. */
  full?: boolean | undefined
}

const variants: Record<Variant, string> = {
  primary:
    'px-5 bg-accent text-on-accent disabled:bg-sunken enabled:hover:bg-accent-pressed enabled:active:bg-accent-pressed',
  secondary: 'px-5 bg-sunken text-ink enabled:hover:bg-line enabled:active:bg-line',
  ghost: 'px-3 text-accent-ink enabled:hover:bg-sunken enabled:active:bg-line',
  danger:
    'px-5 bg-danger-soft text-danger disabled:bg-sunken enabled:hover:opacity-80 enabled:active:opacity-80',
}

/** Does not submit a form unless `type="submit"` is given. */
export function Button({
  variant = 'primary',
  full = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={cx(
        'inline-flex min-h-12 min-w-11 touch-manipulation items-center justify-center gap-2 rounded-control py-2 text-body font-semibold transition duration-150 select-none',
        variants[variant],
        'disabled:text-muted',
        full && 'w-full',
        className,
      )}
    />
  )
}
