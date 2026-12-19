import { Button, ErrorText } from '../../ui'
import { useSave } from './useSave'

type DeleteItemProps = {
  /** What deleting does to entries. */
  description: string
  onDelete: () => Promise<void>
  onDeleted: () => void
  onCancel: () => void
}

/** Asks before deleting, because a delete cannot be undone. */
export function DeleteItem({ description, onDelete, onDeleted, onCancel }: DeleteItemProps) {
  const { save, error } = useSave()

  return (
    <div className="flex flex-col gap-4">
      <p className="text-pretty text-muted">{description} This cannot be undone.</p>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <div className="flex flex-col gap-2">
        <Button
          variant="danger"
          full
          onClick={async () => {
            if (await save(onDelete)) onDeleted()
          }}
        >
          Delete
        </Button>
        <Button variant="secondary" full onClick={onCancel}>
          Keep it
        </Button>
      </div>
    </div>
  )
}
