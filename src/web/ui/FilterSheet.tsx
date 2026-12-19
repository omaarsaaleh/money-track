import { useId, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Chip } from './Chip'
import { Sheet } from './Sheet'

/** A long list, such as every merchant, starts with this many options. */
const FIRST_SHOWN = 8

export type FilterGroup = {
  label: string
  options: { value: string; label: string }[]
  /** `null` when nothing is chosen. */
  value: string | null
  onChange: (value: string | null) => void
}

type FilterSheetProps = {
  open: boolean
  onClose: () => void
  groups: FilterGroup[]
  onClear: () => void
  /** Extra filters, shown above the groups. */
  children?: ReactNode
}

/** Choices apply right away. "Done" only closes the sheet. Groups without options are left out. */
export function FilterSheet({ open, onClose, groups, onClear, children }: FilterSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filters"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onClear}>
            Clear all
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        {children}
        {groups.map((group) =>
          group.options.length > 0 ? <OptionGroup key={group.label} {...group} /> : null,
        )}
      </div>
    </Sheet>
  )
}

function OptionGroup({ label, options, value, onChange }: FilterGroup) {
  const headingId = useId()
  const [showAll, setShowAll] = useState(false)
  const shown = showAll
    ? options
    : options.filter((option, index) => index < FIRST_SHOWN || option.value === value)

  return (
    <section role="group" aria-labelledby={headingId}>
      <h3 id={headingId} className="mb-2 text-label font-semibold">
        {label}
      </h3>
      <div className="flex flex-wrap gap-2">
        {shown.map((option) => {
          const selected = option.value === value
          return (
            <Chip
              key={option.value}
              selected={selected}
              onClick={() => onChange(selected ? null : option.value)}
            >
              {option.label}
            </Chip>
          )
        })}
      </div>
      {options.length > FIRST_SHOWN ? (
        <Button
          variant="ghost"
          className="mt-1 -ml-3"
          aria-expanded={showAll}
          aria-describedby={headingId}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Show fewer' : 'Show all'}
        </Button>
      ) : null}
    </section>
  )
}
