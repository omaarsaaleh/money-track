import type { Entry } from '../../../core/domain/entry'
import {
  formatDay,
  usePaymentMethodLookup,
  useSettings,
  useToday,
  type CategoryView,
} from '../../hooks'
import { Amount } from '../../ui'
import { costText, originalText } from './entry-text'

/** Everything that was recorded. Fields left empty are not mentioned. */
export function EntryDetails({ entry, category }: { entry: Entry; category: CategoryView }) {
  const { mainCurrency } = useSettings()
  const paymentMethodFor = usePaymentMethodLookup()
  const today = useToday()
  const isIncome = entry.type === 'income'
  const isRefunded = entry.refundedAt !== undefined

  const details = [
    { label: 'Date', value: formatDay(entry.date, today) },
    { label: 'Paid as', value: originalText(entry, mainCurrency) },
    { label: 'Category', value: category.name },
    { label: isIncome ? 'From' : 'Merchant', value: entry.merchant },
    { label: 'Via', value: entry.via },
    { label: 'Payment method', value: paymentMethodFor(entry.paymentMethodId) },
    { label: 'Note', value: entry.note },
  ]

  return (
    <>
      <Amount
        text={costText(entry, mainCurrency)}
        currency={mainCurrency}
        size="hero"
        tone={isIncome ? 'income' : 'neutral'}
        struck={isRefunded}
      />
      {isRefunded ? (
        <p className="mt-1 text-label text-muted">Refunded, so it does not count as spending</p>
      ) : null}
      <dl className="mt-3 divide-y divide-line">
        {details.map(({ label, value }) =>
          value ? (
            <div key={label} className="flex justify-between gap-6 py-3">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 text-right wrap-anywhere whitespace-pre-line">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </>
  )
}
