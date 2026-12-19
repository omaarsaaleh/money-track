import type { ComponentProps } from 'react'
import { controlStyles } from './control'
import { cx } from './cx'

/** Also used for dates and numbers: pass `type`. */
export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      {...props}
      // iOS centers the text of date inputs unless told otherwise.
      className={cx(controlStyles, '[&::-webkit-date-and-time-value]:text-left', className)}
    />
  )
}
