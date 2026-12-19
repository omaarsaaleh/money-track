import { Button, Sheet } from '../../ui'

type DiscardSheetProps = { open: boolean; onClose: () => void; onDiscard: () => void }

export function DiscardSheet({ open, onClose, onDiscard }: DiscardSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Discard your changes?"
      footer={
        <div className="flex flex-col gap-2">
          <Button full onClick={onClose}>
            Keep editing
          </Button>
          <Button variant="danger" full onClick={onDiscard}>
            Discard changes
          </Button>
        </div>
      }
    >
      <p className="text-muted">The entry stays as it was last saved.</p>
    </Sheet>
  )
}
