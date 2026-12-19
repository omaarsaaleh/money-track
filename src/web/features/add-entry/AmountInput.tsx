import { Amount } from '../../ui'
import { showTyped, type EntryForm, type MoneyField } from './form'
import { MoneyButton } from './MoneyButton'

type AmountInputProps = {
  form: EntryForm
  mainCurrency: string
  /** The amount was changed, but the cost was not. */
  isCostOutdated: boolean
  active: MoneyField
  onActivate: (field: MoneyField) => void
}

/** Shows what the number pad types. Another currency adds its cost in the main currency. */
export function AmountInput({
  form,
  mainCurrency,
  isCostOutdated,
  active,
  onActivate,
}: AmountInputProps) {
  const { type, amount, cost, currency } = form
  const isIncome = type === 'income'

  if (currency === undefined) {
    return (
      <p aria-live="polite" className="max-w-full">
        <span className="sr-only">Amount </span>
        <Amount
          size="hero"
          text={`${isIncome && amount ? '+' : ''}${showTyped(amount)}`}
          currency={mainCurrency}
          tone={amount === '' ? 'muted' : isIncome ? 'income' : 'neutral'}
        />
      </p>
    )
  }

  return (
    <div
      role="group"
      aria-label="Amounts"
      className="grid w-full grid-cols-[minmax(0,1fr)_minmax(calc(50%---spacing(1)),auto)] gap-2"
    >
      <MoneyButton
        label={`${isIncome ? 'Received' : 'Paid'} in ${currency || 'another currency'}`}
        text={amount}
        isActive={active === 'amount'}
        onClick={() => onActivate('amount')}
      />
      <MoneyButton
        label={`${isIncome ? 'Value' : 'Cost'} in ${mainCurrency}`}
        text={cost}
        hint={isCostOutdated ? `Check the cost in ${mainCurrency}` : undefined}
        isActive={active === 'cost'}
        onClick={() => onActivate('cost')}
      />
    </div>
  )
}
