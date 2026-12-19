import { ChevronRight } from 'lucide-react'
import { formatDay, usePaymentMethodLookup, useToday } from '../../hooks'
import type { EntryForm } from './form'

/** Opens the optional fields, and shows what is already filled in there. */
export function DetailsButton({ form, onClick }: { form: EntryForm; onClick: () => void }) {
  const today = useToday()
  const paymentMethodFor = usePaymentMethodLookup()
  const via = form.type === 'spending' ? form.via.trim() : ''

  const summary = [
    [form.merchant.trim(), via && `via ${via}`].filter(Boolean).join(' '),
    paymentMethodFor(form.paymentMethodId),
    form.date && formatDay(form.date, today),
    form.currency,
    form.note.trim(),
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="flex h-11 shrink-0 touch-manipulation items-center gap-3 border-t border-line text-left text-label transition-colors duration-150 select-none active:text-muted"
    >
      <span className="shrink-0 text-muted">{summary ? 'Details' : 'More details'}</span>
      <span className="min-w-0 flex-1 truncate text-right">{summary}</span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
    </button>
  )
}
