import { cleanAmountText } from '../../hooks'
import { currencySizes, Field, numberSize } from '../../ui'
import { cx } from '../../ui/cx'
import { decimalsOf, type EntryForm, type UpdateForm } from './form'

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
  const amount = {
    value: form.amount,
    error: errors.amount,
    autoFocus,
    onChange: (text: string) => onChange((current) => ({ ...current, amount: text })),
  }

  if (form.currency === undefined) {
    return (
      <MoneyInput
        {...amount}
        label="Amount"
        hideLabel
        size="hero"
        currency={mainCurrency}
        tone={isIncome ? 'income' : 'neutral'}
      />
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <MoneyInput
        {...amount}
        label={`${isIncome ? 'Received' : 'Paid'} in ${form.currency || 'another currency'}`}
        size="title"
        currency={form.currency}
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

/** Uses the type scale of `Amount`, so a long amount gets smaller instead of running off. */
function MoneyInput(props: MoneyInputProps) {
  const { label, hideLabel, hint, size, value, currency, tone, error, autoFocus, onChange } = props
  const decimals = decimalsOf(currency)

  return (
    <Field label={label} hideLabel={hideLabel} hint={hint} error={error}>
      {(control) => (
        <div
          className={cx(
            'flex items-baseline gap-2 border-b transition-colors duration-150',
            error ? 'border-danger' : 'border-line focus-within:border-ink',
          )}
        >
          <input
            {...control}
            value={value}
            onChange={({ target }) => onChange(cleanAmountText(target.value, decimals))}
            inputMode={decimals === 0 ? 'numeric' : 'decimal'}
            enterKeyHint="done"
            autoComplete="off"
            placeholder="0"
            // The screen opens to type the amount, so the keyboard comes up with it.
            autoFocus={autoFocus}
            className={cx(
              'min-w-0 flex-1 bg-transparent py-1 tabular-nums caret-pulse outline-none placeholder:text-muted',
              numberSize(size, value.length),
              tone === 'income' ? 'text-income' : 'text-ink',
            )}
          />
          <span aria-hidden="true" className={cx('shrink-0 text-muted', currencySizes[size])}>
            {currency}
          </span>
        </div>
      )}
    </Field>
  )
}
