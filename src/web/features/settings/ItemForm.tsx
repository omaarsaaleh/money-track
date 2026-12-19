import { useState } from 'react'
import { Button, Field, SegmentedControl, TextInput } from '../../ui'
import type { NamedItem } from './NamedItems'
import { useSave } from './useSave'

const VISIBILITY: { value: 'shown' | 'hidden'; label: string }[] = [
  { value: 'shown', label: 'Show' },
  { value: 'hidden', label: 'Hide' },
]

type ItemFormProps = {
  /** Leave out to add a new one. */
  item: NamedItem | undefined
  /** One item, as used in labels. For example "spending category". */
  kind: string
  onSave: (name: string, hidden: boolean) => Promise<void>
  onSaved: () => void
  /** Leave out when the item cannot be deleted. */
  onAskDelete?: (() => void) | undefined
}

export function ItemForm({ item, kind, onSave, onSaved, onAskDelete }: ItemFormProps) {
  const { save, error } = useSave()
  const [name, setName] = useState(item?.name ?? '')
  const [hidden, setHidden] = useState(item?.hidden ?? false)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (await save(() => onSave(name, hidden))) onSaved()
      }}
    >
      <Field label="Name" error={error}>
        {(control) => (
          <TextInput
            {...control}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            enterKeyHint="done"
            // Someone editing may only want to hide it, so the keyboard stays away.
            data-autofocus={item ? undefined : true}
          />
        )}
      </Field>
      {item ? (
        <div>
          <p aria-hidden="true" className="mb-1.5 text-label font-medium">
            When adding an entry
          </p>
          <SegmentedControl
            label="When adding an entry"
            options={VISIBILITY}
            value={hidden ? 'hidden' : 'shown'}
            onChange={(value) => setHidden(value === 'hidden')}
          />
          <p className="mt-1.5 text-caption text-pretty text-muted">
            Hiding it does not change entries that already use it.
          </p>
        </div>
      ) : null}
      <Button type="submit" full>
        Save
      </Button>
      {onAskDelete ? (
        <Button variant="danger" full onClick={onAskDelete}>
          Delete {kind}
        </Button>
      ) : null}
    </form>
  )
}
