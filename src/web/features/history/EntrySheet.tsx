import type { Entry } from '../../../core/domain/entry'
import { useCategoryLookup } from '../../hooks'
import { Sheet } from '../../ui'
import { entryName } from './entry-text'
import { EntryActions } from './EntryActions'
import { EntryDetails } from './EntryDetails'

type EntrySheetProps = {
  /** The sheet is open while there is an entry. */
  entry: Entry | null
  onClose: () => void
  onEdit: (entry: Entry) => void
}

export function EntrySheet({ entry, onClose, onEdit }: EntrySheetProps) {
  const categoryFor = useCategoryLookup()
  const category = categoryFor(entry?.categoryId)
  const name = entry ? entryName(entry, category) : ''

  return (
    <Sheet
      open={entry !== null}
      onClose={onClose}
      title={name}
      footer={
        entry ? (
          <EntryActions entry={entry} name={name} onClose={onClose} onEdit={() => onEdit(entry)} />
        ) : null
      }
    >
      {entry ? <EntryDetails entry={entry} category={category} /> : null}
    </Sheet>
  )
}
