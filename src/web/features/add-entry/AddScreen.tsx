import { X } from 'lucide-react'
import type { Entry } from '../../../core/domain/entry'
import { formatAmount, useEntryActions, useLeave } from '../../hooks'
import { IconButton, useToast } from '../../ui'
import { clearDraft, updateDraft, useDraft } from './draft'
import { EntryForm } from './EntryForm'
import { EMPTY_FORM } from './form'

/** Opens from the + in the tab bar. Closing keeps what was typed for next time. */
export default function AddScreen() {
  const { addEntry, deleteEntry } = useEntryActions()
  const draft = useDraft()
  const toast = useToast()
  const leave = useLeave('/')

  async function undo(entry: Entry) {
    try {
      await deleteEntry(entry.id)
      toast({ message: 'Entry removed' })
    } catch (cause) {
      console.error(cause)
      toast({ message: 'Could not undo. The entry is still saved.' })
    }
  }

  return (
    <EntryForm
      title="Add entry"
      form={draft}
      onChange={updateDraft}
      initial={EMPTY_FORM}
      saveLabel="Save"
      focusAmount
      leading={
        <IconButton label="Close" className="-ml-2" onClick={leave}>
          <X aria-hidden="true" className="size-6" />
        </IconButton>
      }
      onSave={async (input) => {
        const entry = await addEntry(input)
        clearDraft()
        leave()
        toast({
          message: `Saved ${formatAmount(entry.amount, entry.currency)} ${entry.currency}`,
          action: { label: 'Undo', onClick: () => void undo(entry) },
        })
      }}
    />
  )
}
