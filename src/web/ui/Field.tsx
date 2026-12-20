import { useId, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

/** Spread these on the input, so its label, hint and error are read out with it. */
type ControlProps = {
  id: string
  'aria-describedby'?: string | undefined
  'aria-invalid'?: true | undefined
}

type FieldProps = {
  label: string
  /** Read by screen readers only, when the control speaks for itself. */
  hideLabel?: boolean | undefined
  hint?: string | undefined
  error?: string | undefined
  children: (props: ControlProps) => ReactNode
}

export function Field({ label, hideLabel, hint, error, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ')

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1.5 block truncate text-label font-medium'}
      >
        {label}
      </label>
      {children({
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className="mt-1.5 text-caption text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 flex gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 wrap-break-word">{error}</span>
        </p>
      ) : null}
    </div>
  )
}
