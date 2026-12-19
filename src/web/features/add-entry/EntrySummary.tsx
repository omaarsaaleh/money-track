import { useCategoryLookup, useSettings } from '../../hooks'
import { showTyped, type EntryForm } from './form'

/** The amount and category are behind the sheet, so repeat them for saving from here. */
export function EntrySummary({ form }: { form: EntryForm }) {
  const { mainCurrency } = useSettings()
  const category = useCategoryLookup()(form.categories[form.type].id)
  const amount = form.amount
    ? `${showTyped(form.amount)} ${form.currency ?? mainCurrency}`
    : 'No amount yet'

  return (
    <p aria-live="polite" className="text-label text-muted">
      {amount}, {category.name}
    </p>
  )
}
