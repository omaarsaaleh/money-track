import type { KeyboardEvent } from 'react'
import type { EntryInput } from '../../../core/services/entries'
import { useToday } from '../../hooks'
import { Field, TextInput } from '../../ui'
import { CurrencyField } from './CurrencyField'
import { EntrySummary } from './EntrySummary'
import { withCurrency, type EntryForm, type UpdateForm } from './form'
import { MerchantFields } from './MerchantFields'
import { PaymentMethodField } from './PaymentMethodField'

export type DetailsFieldsProps = {
  form: EntryForm
  initial: EntryForm
  onChange: UpdateForm
  errors: Partial<Record<keyof EntryInput, string>>
}

export function DetailsFields({ form, initial, onChange, errors }: DetailsFieldsProps) {
  const today = useToday()

  return (
    <div className="flex flex-col gap-5" onKeyDown={closeKeyboard}>
      <EntrySummary form={form} />
      <MerchantFields form={form} onChange={onChange} />
      <PaymentMethodField
        value={form.paymentMethodId}
        initialId={initial.paymentMethodId || form.paymentMethodId}
        onChange={(paymentMethodId) => onChange((current) => ({ ...current, paymentMethodId }))}
      />
      <Field label="Date" error={errors.date}>
        {(control) => (
          <TextInput
            {...control}
            type="date"
            value={form.date ?? today}
            onChange={({ target: { value } }) =>
              onChange((current) => ({ ...current, date: value || initial.date }))
            }
          />
        )}
      </Field>
      <Field label="Note">
        {(control) => (
          <TextInput
            {...control}
            value={form.note}
            onChange={({ target: { value } }) =>
              onChange((current) => ({ ...current, note: value }))
            }
            autoComplete="off"
            enterKeyHint="done"
          />
        )}
      </Field>
      <CurrencyField
        value={form.currency}
        error={errors.currency}
        onChange={(currency) => onChange((current) => withCurrency(current, currency))}
      />
    </div>
  )
}

/** The keyboard's "done" key sends Enter, which does not close the keyboard by itself. */
function closeKeyboard(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.target.blur()
}
