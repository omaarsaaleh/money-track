import { useCategories, useSuggestions } from '../../hooks'
import { SuggestInput } from '../../ui'
import { withMerchant, type EntryForm, type UpdateForm } from './form'

export function MerchantFields({ form, onChange }: { form: EntryForm; onChange: UpdateForm }) {
  const { merchants, vias, lastEntryFor } = useSuggestions(form.type)
  const categories = useCategories(form.type)
  const isSpending = form.type === 'spending'

  // Runs for typing too, because a name typed in full is no longer offered as a suggestion.
  function changeMerchant(merchant: string) {
    const last = lastEntryFor(merchant)
    const isOffered = categories.some(({ id }) => id === last?.categoryId)
    onChange((current) =>
      withMerchant(current, merchant, {
        categoryId: isOffered ? last?.categoryId : undefined,
        via: last?.via,
      }),
    )
  }

  return (
    <>
      <SuggestInput
        label={isSpending ? 'Merchant' : 'From'}
        value={form.merchant}
        onChange={changeMerchant}
        suggestions={merchants}
      />
      {isSpending ? (
        <SuggestInput
          label="Via"
          value={form.via}
          onChange={(via) => onChange((current) => ({ ...current, via, isViaChosen: true }))}
          suggestions={vias}
          placeholder="App or store used"
        />
      ) : null}
    </>
  )
}
