import { useEntryActions } from '../../hooks'
import { clearDraft, updateDraft, useDraft } from './draft'
import { EntryForm } from './EntryForm'
import { EMPTY_FORM, type EntryForm as Form } from './form'
import { useSavedNotice } from './useSavedNotice'

export default function AddScreen() {
  const { addEntry } = useEntryActions()
  const draft = useDraft()
  const { notice, showSaved, dismiss } = useSavedNotice()

  function update(change: (form: Form) => Form) {
    if (isAmountInUse(updateDraft(change))) dismiss()
  }

  return (
    <EntryForm
      title="Add entry"
      form={draft}
      onChange={update}
      initial={EMPTY_FORM}
      saveLabel="Save"
      notice={isAmountInUse(draft) ? undefined : notice}
      onSave={async (input) => {
        const entry = await addEntry(input)
        clearDraft()
        showSaved(entry)
      }}
    />
  )
}

/** The notice sits where the amount goes, so it makes way as soon as that is needed. */
function isAmountInUse({ amount, currency }: Form): boolean {
  return amount !== '' || currency !== undefined
}
