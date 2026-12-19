import { X } from 'lucide-react'
import { Chip } from '../../ui'

export function RemovableChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Chip aria-label={`Remove filter: ${label}`} onClick={onRemove}>
      <span className="truncate">{label}</span>
      <X aria-hidden className="size-4 shrink-0 text-muted" />
    </Chip>
  )
}
