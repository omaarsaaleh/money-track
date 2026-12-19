import { usePaymentMethodLookup, usePaymentMethods } from '../../hooks'
import { Chip } from '../../ui'

type PaymentMethodFieldProps = {
  value: string
  /** Offered even when it is hidden in settings, because the entry already uses it. */
  initialId: string
  onChange: (id: string) => void
}

export function PaymentMethodField({ value, initialId, onChange }: PaymentMethodFieldProps) {
  const visible = usePaymentMethods()
  const initialName = usePaymentMethodLookup()(initialId)
  const isInitialHidden = initialName !== undefined && visible.every(({ id }) => id !== initialId)
  const methods = isInitialHidden ? [{ id: initialId, name: initialName }, ...visible] : visible
  if (methods.length === 0) return null

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-label font-medium">Payment method</legend>
      <div className="flex flex-wrap gap-2">
        {methods.map(({ id, name }) => (
          <Chip key={id} selected={id === value} onClick={() => onChange(id === value ? '' : id)}>
            {name}
          </Chip>
        ))}
      </div>
    </fieldset>
  )
}
