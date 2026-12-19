import { useRef, useState, type ReactNode } from 'react'
import type { EntryInput } from '../../../core/services/entries'
import { InvalidEntryError, isValidDate, useSettings, useToday } from '../../hooks'
import { Button, ErrorText, NumberPad, SegmentedControl } from '../../ui'
import { AmountInput } from './AmountInput'
import { CategoryChips } from './CategoryChips'
import { DetailsButton } from './DetailsButton'
import { DetailsSheet } from './DetailsSheet'
import {
  decimalsOf,
  isCostOutdated,
  toInput,
  type EntryForm as Form,
  type MoneyField,
  type UpdateForm,
} from './form'
import { LivePulse } from './LivePulse'
import { SavedNotice, type Notice } from './SavedNotice'

const TYPES: { value: Form['type']; label: string }[] = [
  { value: 'spending', label: 'Spending' },
  { value: 'income', label: 'Income' },
]

type FormError = { field: keyof EntryInput | 'save'; message: string }

type EntryFormProps = {
  title: string
  form: Form
  onChange: UpdateForm
  /** The form before any changes. */
  initial: Form
  saveLabel: string
  /** The entry being edited. */
  entryId?: string | undefined
  /** Shown before the type, such as a Back button. */
  leading?: ReactNode
  /** Takes the place of the amount while nothing is typed. */
  notice?: Notice | undefined
  /** When this fails, the form stays as it is and shows why. */
  onSave: (input: EntryInput) => Promise<void>
}

/**
 * Fills the space above the tab bar. Nothing moves when the type or category changes: the number
 * pad takes the height that the rest, which is always the same, leaves over.
 */
export function EntryForm({
  title,
  form,
  onChange,
  initial,
  saveLabel,
  entryId,
  leading,
  notice,
  onSave,
}: EntryFormProps) {
  const { mainCurrency } = useSettings()
  const today = useToday()
  const [moneyField, setMoneyField] = useState<MoneyField>('amount')
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [error, setError] = useState<FormError>()
  const isSaving = useRef(false)

  const isCost = form.currency !== undefined && moneyField === 'cost'
  const currency = isCost ? mainCurrency : (form.currency ?? mainCurrency)
  // Errors about a detail are shown next to it, in the sheet.
  const isDetailsError = error?.field === 'currency' || error?.field === 'date'

  const update: UpdateForm = (change) => {
    onChange(change)
    setError(undefined)
  }

  function activate(field: MoneyField) {
    setMoneyField(field)
    setError(undefined)
  }

  async function save() {
    if (isSaving.current) return
    isSaving.current = true
    setError(undefined)
    setIsDetailsOpen(false)
    try {
      await onSave(toInput(form, mainCurrency))
      setMoneyField('amount')
    } catch (cause) {
      showError(cause)
    } finally {
      isSaving.current = false
    }
  }

  function showError(cause: unknown) {
    if (!(cause instanceof InvalidEntryError)) {
      console.error(cause)
      setError({ field: 'save', message: 'This entry was not saved. Try again.' })
      return
    }
    const { field, message } = cause
    setError({ field, message })
    if (field === 'amount') setMoneyField('amount')
    if (field === 'amountInMain') setMoneyField('cost')
    if (field === 'currency' || field === 'date') setIsDetailsOpen(true)
  }

  const saveButton = (
    <Button full disabled={form.amount === ''} onClick={() => void save()}>
      {saveLabel}
    </Button>
  )

  return (
    <main className="mx-auto flex h-dvh w-full max-w-xl scrollbar-none flex-col gap-1 overflow-y-auto px-4 pt-[calc(env(safe-area-inset-top)+--spacing(2))] pb-[calc(env(safe-area-inset-bottom)+--spacing(16))] [@media(max-height:599px)]:pt-[env(safe-area-inset-top)] [@media(max-height:599px)]:pb-[calc(env(safe-area-inset-bottom)+--spacing(14))] [@media(min-height:620px)]:gap-2">
      <h1 className="sr-only">{title}</h1>
      <div className="flex shrink-0 items-center gap-1">
        {leading}
        <div className="min-w-0 flex-1">
          <SegmentedControl
            label="Type"
            options={TYPES}
            value={form.type}
            onChange={(type) => update((current) => ({ ...current, type }))}
          />
        </div>
      </div>
      {/* The pulse gets 40% of the free height, or less when the number pad needs it. 22.5rem is
          everything else on the screen, and 14.75rem the smallest number pad. */}
      <div className="-mx-4 flex h-[calc(4.25rem+max(0rem,min(var(--free)*0.4,var(--free)-14.75rem)))] shrink-0 flex-col px-4 [--free:calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-22.5rem)] [container-type:size]">
        <div className="flex h-17 shrink-0 items-center">
          <SavedNotice notice={notice} />
          {notice ? null : (
            <AmountInput
              form={form}
              mainCurrency={mainCurrency}
              isCostOutdated={isCostOutdated(form, initial)}
              active={moneyField}
              onActivate={activate}
            />
          )}
        </div>
        <LivePulse
          form={form}
          date={form.date && isValidDate(form.date) ? form.date : today}
          exceptId={entryId}
        />
      </div>
      <CategoryChips
        type={form.type}
        selectedId={form.categories[form.type].id}
        initialId={initial.categories[form.type].id}
        onToggle={update}
      />
      {error && !isDetailsError ? (
        // The same height as the button it replaces, so nothing moves.
        <div className="flex h-11 shrink-0 items-center justify-center">
          <ErrorText>{error.message}</ErrorText>
        </div>
      ) : (
        <DetailsButton form={form} onClick={() => setIsDetailsOpen(true)} />
      )}
      <div className="flex min-h-59 flex-1 flex-col">
        <NumberPad
          value={isCost ? form.cost : form.amount}
          onChange={(text) =>
            update((current) => ({ ...current, [isCost ? 'cost' : 'amount']: text }))
          }
          decimals={decimalsOf(currency)}
        />
      </div>
      <div className="shrink-0">{saveButton}</div>
      <DetailsSheet
        open={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        form={form}
        initial={initial}
        onChange={update}
        errors={error ? { [error.field]: error.message } : {}}
        saveButton={saveButton}
      />
    </main>
  )
}
