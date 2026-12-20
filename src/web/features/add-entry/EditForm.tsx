import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { Entry } from '../../../core/domain/entry'
import { useEntryActions, useLeave, useSettings } from '../../hooks'
import { IconButton, useToast } from '../../ui'
import { DiscardSheet } from './DiscardSheet'
import { EntryForm } from './EntryForm'
import { formFrom, isChanged } from './form'

export function EditForm({ entry }: { entry: Entry }) {
  const { mainCurrency } = useSettings()
  const { updateEntry } = useEntryActions()
  const toast = useToast()
  const leave = useLeave('/history')
  const [initial] = useState(() => formFrom(entry, mainCurrency))
  const [form, setForm] = useState(initial)
  const [isAsking, setIsAsking] = useState(false)

  return (
    <>
      <EntryForm
        title="Edit entry"
        entryId={entry.id}
        form={form}
        onChange={setForm}
        initial={initial}
        saveLabel="Save changes"
        leading={
          <IconButton
            label="Back"
            className="-ml-2"
            onClick={() => (isChanged(form, initial) ? setIsAsking(true) : leave())}
          >
            <ChevronLeft aria-hidden="true" className="size-6" />
          </IconButton>
        }
        onSave={async (input) => {
          await updateEntry(entry.id, input)
          leave()
          toast({ message: 'Changes saved' })
        }}
      />
      <DiscardSheet open={isAsking} onClose={() => setIsAsking(false)} onDiscard={leave} />
    </>
  )
}
