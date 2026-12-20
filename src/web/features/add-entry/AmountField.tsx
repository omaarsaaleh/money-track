import { useId } from 'react'
import { CircleAlert } from 'lucide-react'
import { cx } from '../../ui/cx'
import { cleanAmount, decimalsOf, type EntryForm, type UpdateForm } from './form'

type AmountFieldProps = {
  form: EntryForm
  mainCurrency: string
  /** The amount was changed, but the cost was not. */
  isCostOutdated: boolean
  errors: { amount?: string | undefined; amountInMain?: string | undefined }
  /** Opens the phone keyboard as the screen opens. */
  autoFocus?: boolean | undefined
  onChange: UpdateForm
}

/** The amount, typed on the phone's number keyboard. Another currency adds its cost. */
export function AmountField(props: AmountFieldProps) {
  const { form, mainCurrency, isCostOutdated, errors, autoFocus, onChange } = props
  const isIncome = form.type === 'income'

  if (form.currency === undefined) {
    return (
      <MoneyInput
        label="Amount"
        hideLabel
        size="hero"
        value={form.amount}
        currency={mainCurrency}
        tone={isIncome ? 'income' : 'neutral'}
        error={errors.amount}
        autoFocus={autoFocus}
        onChange={(amount) => onChange((current) => ({ ...current, amount }))}
      />
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <MoneyInput
        label={`${isIncome ? 'Received' : 'Paid'} in ${form.currency || 'another currency'}`}
        size="title"
        value={form.amount}
        currency={form.currency}
        error={errors.amount}
        autoFocus={autoFocus}
        onChange={(amount) => onChange((current) => ({ ...current, amount }))}
      />
      <MoneyInput
        label={`${isIncome ? 'Value' : 'Cost'} in ${mainCurrency}`}
        hint={isCostOutdated ? `Check the cost in ${mainCurrency}` : undefined}
        size="title"
        value={form.cost}
        currency={mainCurrency}
        error={errors.amountInMain}
        onChange={(cost) => onChange((current) => ({ ...current, cost }))}
      />
    </div>
  )
}

type MoneyInputProps = {
  label: string
  hideLabel?: boolean
  hint?: string | undefined
  size: 'hero' | 'title'
  /** Typed text, such as "" or "12.5". */
  value: string
  /** Sets the decimals, and is shown after the number. May be half typed. */
  currency: string
  tone?: 'neutral' | 'income'
  error?: string | undefined
  autoFocus?: boolean | undefined
  onChange: (value: string) => void
}

const sizes = {
  hero: 'text-hero font-light tracking-tighter',
  title: 'text-title font-medium',
}

function MoneyInput(props: MoneyInputProps) {
  const { label, hideLabel, hint, size, value, currency, tone, error, autoFocus, onChange } = props
  const id = useId()
  const decimals = decimalsOf(currency)
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1 block truncate text-caption text-muted'}
      >
        {label}
      </label>
      <div
        className={cx(
          'flex items-baseline gap-2 border-b transition-colors duration-150',
          error ? 'border-danger' : 'border-line focus-within:border-ink',
        )}
      >
        <input
          id={id}
          value={value}
          onChange={({ target }) => onChange(cleanAmount(target.value, decimals))}
          inputMode={decimals === 0 ? 'numeric' : 'decimal'}
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0"
          // The screen opens to type the amount, so the keyboard comes up with it.
          autoFocus={autoFocus}
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? true : undefined}
          className={cx(
            'min-w-0 flex-1 bg-transparent py-1 tabular-nums caret-pulse outline-none placeholder:text-muted',
            sizes[size],
            tone === 'income' ? 'text-income' : 'text-ink',
          )}
        />
        <span
          aria-hidden="true"
          className={cx('shrink-0 text-muted', size === 'hero' ? 'text-body' : 'text-label')}
        >
          {currency}
        </span>
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-caption font-semibold">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 wrap-break-word">{error}</span>
        </p>
      ) : null}
    </div>
  )
}
