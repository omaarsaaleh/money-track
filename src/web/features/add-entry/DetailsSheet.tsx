import type { ReactNode } from 'react'
import { Button, Sheet } from '../../ui'
import { DetailsFields, type DetailsFieldsProps } from './DetailsFields'

type DetailsSheetProps = DetailsFieldsProps & {
  open: boolean
  onClose: () => void
  /** Saves from here too, which spares a tap on the way back. */
  saveButton: ReactNode
}

export function DetailsSheet({ open, onClose, saveButton, ...fields }: DetailsSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="More details"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
          {saveButton}
        </div>
      }
    >
      <DetailsFields {...fields} />
    </Sheet>
  )
}
