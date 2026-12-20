import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { EntryInput } from '../../../core/services/entries'
import { InvalidEntryError, isValidDate, useSettings, useToday } from '../../hooks'
import { Button, ErrorText, SegmentedControl, useKeyboardInset } from '../../ui'
import { AmountField } from './AmountField'
import { CategoryChips } from './CategoryChips'
import { DetailsFields } from './DetailsFields'
import { isCostOutdated, toInput, type EntryForm as Form, type UpdateForm } from './form'
import { MonthTotal } from './MonthTotal'

const TYPES: { value: Form['type']; label: string }[] = [
  { value: 'spending', label: 'Spending' },
  { value: 'income', label: 'Income' },
]

/** Errors about these are shown next to their field. The rest go above Save. */
const FIELD_ERRORS = new Set<FormError['field']>(['amount', 'amountInMain', 'currency', 'date'])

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
  /** Shown before the type, such as a Close or Back button. */
  leading?: ReactNode
  /** Opens the phone keyboard on the amount as the screen opens. */
  focusAmount?: boolean | undefined
  /** When this fails, the form stays as it is and shows why. */
  onSave: (input: EntryInput) => Promise<void>
}

/**
 * Every field on one screen that scrolls. The amount comes first, so the phone's number keyboard
 * covers only the optional fields. Save stays above the keyboard.
 */
export function EntryForm({
  title,
  form,
  onChange,
  initial,
  saveLabel,
  entryId,
  leading,
  focusAmount,
  onSave,
}: EntryFormProps) {
  const { mainCurrency } = useSettings()
  const today = useToday()
  const keyboardInset = useKeyboardInset()
  const [error, setError] = useState<FormError>()
  const isSaving = useRef(false)
  const errors = error ? { [error.field]: error.message } : {}

  const update: UpdateForm = (change) => {
    onChange(change)
    setError(undefined)
  }

  async function save() {
    if (isSaving.current) return
    isSaving.current = true
    setError(undefined)
    try {
      await onSave(toInput(form, mainCurrency))
    } catch (cause) {
      showError(cause)
    } finally {
      isSaving.current = false
    }
  }

  function showError(cause: unknown) {
    if (cause instanceof InvalidEntryError) {
      setError({ field: cause.field, message: cause.message })
      return
    }
    console.error(cause)
    setError({ field: 'save', message: 'This entry was not saved. Try again.' })
  }

  return (
    <main
      onKeyDown={closeKeyboard}
      className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-[calc(env(safe-area-inset-top)+--spacing(2))]"
    >
      <h1 className="sr-only">{title}</h1>
      <div className="flex items-center gap-1">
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
      <div className="mt-4 flex flex-col gap-2">
        <AmountField
          form={form}
          mainCurrency={mainCurrency}
          isCostOutdated={isCostOutdated(form, initial)}
          errors={errors}
          autoFocus={focusAmount}
          onChange={update}
        />
        <MonthTotal
          form={form}
          date={form.date && isValidDate(form.date) ? form.date : today}
          exceptId={entryId}
        />
      </div>
      <div className="mt-4">
        <CategoryChips
          type={form.type}
          selectedId={form.categories[form.type].id}
          initialId={initial.categories[form.type].id}
          onToggle={update}
        />
      </div>
      <div className="mt-3 flex-1 border-t border-line pt-5 pb-6">
        <DetailsFields form={form} initial={initial} onChange={update} errors={errors} />
      </div>
      <div
        className="sticky -mx-4 flex flex-col gap-2 border-t border-line bg-page px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+--spacing(3))]"
        style={{ bottom: keyboardInset }}
      >
        {error && !FIELD_ERRORS.has(error.field) ? <ErrorText>{error.message}</ErrorText> : null}
        <Button full disabled={form.amount === ''} onClick={() => void save()}>
          {saveLabel}
        </Button>
      </div>
    </main>
  )
}

/** The keyboard's "done" key sends Enter, which does not close the keyboard by itself. */
function closeKeyboard(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.target.blur()
}
