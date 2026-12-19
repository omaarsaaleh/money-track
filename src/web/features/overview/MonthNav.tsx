import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../ui'

type MonthNavProps = {
  month: string
  /** Left out when there is nothing further in that direction. */
  onOlder: (() => void) | undefined
  onNewer: (() => void) | undefined
}

export function MonthNav({ month, onOlder, onNewer }: MonthNavProps) {
  return (
    <div className="-my-2 flex items-center justify-between">
      <IconButton label="Previous month" disabled={!onOlder} onClick={onOlder}>
        <ChevronLeft aria-hidden="true" className="size-6" />
      </IconButton>
      <h2 aria-live="polite" className="min-w-0 text-center text-body font-medium">
        {month}
      </h2>
      <IconButton label="Next month" disabled={!onNewer} onClick={onNewer}>
        <ChevronRight aria-hidden="true" className="size-6" />
      </IconButton>
    </div>
  )
}
