import type { EntryType } from '../../../core/domain/entry'
import { SegmentedControl } from '../../ui'

const OPTIONS: { value: EntryType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'spending', label: 'Spending' },
  { value: 'income', label: 'Income' },
]

type TypeFilterProps = {
  value: EntryType | undefined
  onChange: (value: EntryType | null) => void
}

export function TypeFilter({ value, onChange }: TypeFilterProps) {
  return (
    <section>
      <h3 className="mb-2 text-label font-semibold">Type</h3>
      <SegmentedControl
        label="Type"
        options={OPTIONS}
        value={value ?? 'all'}
        onChange={(next) => onChange(next === 'all' ? null : next)}
      />
    </section>
  )
}
