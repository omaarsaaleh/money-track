import { useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { Button, CategoryMark, ListRow, Sheet } from '../../ui'
import { DeleteItem } from './DeleteItem'
import { ItemForm } from './ItemForm'

export type NamedItem = { id: string; name: string; hidden: boolean; color?: string }

export type Deletion = {
  onDelete: (id: string) => Promise<void>
  /** What deleting the item does to entries. */
  describe: (id: string) => string
}

type NamedItemsProps = {
  /** For example "Payment methods". */
  title: string
  /** One item, as used in labels. For example "payment method". */
  kind: string
  items: NamedItem[]
  onAdd: (name: string) => Promise<void>
  onEdit: (id: string, changes: { name: string; hidden: boolean }) => Promise<void>
  /** Leave out when items cannot be deleted. */
  deletion?: Deletion
}

const chevron = <ChevronRight aria-hidden="true" className="size-5 text-muted" />

/** A row that opens a list to add to, rename, hide and maybe delete. Hidden items come last. */
export function NamedItems(props: NamedItemsProps) {
  const { title, kind, items, onAdd, onEdit, deletion } = props
  const [isListOpen, setIsListOpen] = useState(false)
  const [form, setForm] = useState<{ open: boolean; item?: NamedItem; deleting?: boolean }>({
    open: false,
  })
  const closeForm = () => setForm((current) => ({ ...current, open: false }))
  const { item, deleting = false } = form
  const canDelete = item !== undefined && deletion !== undefined

  const shown = items.filter(({ hidden }) => !hidden)
  const hidden = items.filter(({ hidden }) => hidden)

  async function saveItem(name: string, hide: boolean) {
    if (!item) return onAdd(name)
    if (name !== item.name || hide !== item.hidden) await onEdit(item.id, { name, hidden: hide })
  }

  return (
    <>
      <ListRow
        title={title}
        trailing={
          <span className="flex items-center gap-1 text-label text-muted">
            {hidden.length > 0 ? `${shown.length}, ${hidden.length} hidden` : shown.length}
            {chevron}
          </span>
        }
        onClick={() => setIsListOpen(true)}
      />
      <Sheet
        open={isListOpen}
        onClose={() => setIsListOpen(false)}
        title={title}
        footer={
          <Button full variant="secondary" onClick={() => setForm({ open: true })}>
            <Plus aria-hidden="true" className="size-5" />
            Add {kind}
          </Button>
        }
      >
        <p className="mb-2 text-label text-pretty text-muted">
          Tap one to rename{deletion ? ', hide or delete' : ' or hide'} it. Hidden ones stay on old
          entries.
        </p>
        <ul>
          {[...shown, ...hidden].map((row) => (
            <li key={row.id}>
              <ListRow
                leading={row.color ? <CategoryMark color={row.color} /> : undefined}
                title={row.name}
                subtitle={row.hidden ? 'Hidden' : undefined}
                trailing={chevron}
                onClick={() => setForm({ open: true, item: row })}
              />
            </li>
          ))}
        </ul>
      </Sheet>
      <Sheet
        open={form.open}
        onClose={closeForm}
        title={deleting && item ? `Delete ${item.name}?` : `${item ? 'Edit' : 'Add'} ${kind}`}
      >
        {deleting && canDelete ? (
          <DeleteItem
            description={deletion.describe(item.id)}
            onDelete={() => deletion.onDelete(item.id)}
            onDeleted={closeForm}
            onCancel={() => setForm((current) => ({ ...current, deleting: false }))}
          />
        ) : (
          <ItemForm
            item={item}
            kind={kind}
            onSave={saveItem}
            onSaved={closeForm}
            onAskDelete={
              canDelete ? () => setForm((current) => ({ ...current, deleting: true })) : undefined
            }
          />
        )}
      </Sheet>
    </>
  )
}
