import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { controlStyles } from './control'
import { cx } from './cx'

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative min-w-0">
      <select {...props} className={cx(controlStyles, 'truncate pr-11', className)} />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-3.5 my-auto size-5 text-muted"
      />
    </div>
  )
}
