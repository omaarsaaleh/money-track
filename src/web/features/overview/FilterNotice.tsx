import { Button } from '../../ui'

type FilterNoticeProps = { names: string[]; onClear: () => void }

/** Makes clear that every number on the screen covers only part of the entries. */
export function FilterNotice({ names, onClear }: FilterNoticeProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-control bg-sunken py-1 pr-1 pl-4">
      <p className="min-w-0 text-label wrap-break-word">
        Only <span className="font-semibold">{names.join(', ')}</span>
      </p>
      <Button variant="ghost" aria-label="Clear filters" className="shrink-0" onClick={onClear}>
        Clear
      </Button>
    </div>
  )
}
