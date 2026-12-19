import { useMonths } from '../../hooks'
import { Chip, Field, TextInput } from '../../ui'

type DateFilterProps = {
  from: string | undefined
  to: string | undefined
  onChange: (range: { from?: string | null; to?: string | null }) => void
}

export function DateFilter({ from, to, onChange }: DateFilterProps) {
  const { current, previous } = useMonths()
  const isBackwards = from !== undefined && to !== undefined && from > to

  const monthChip = (label: string, { start, end }: typeof current) => {
    const selected = from === start && to === end
    return (
      <Chip
        selected={selected}
        onClick={() => onChange(selected ? { from: null, to: null } : { from: start, to: end })}
      >
        {label}
      </Chip>
    )
  }

  return (
    <section>
      <h3 className="mb-2 text-label font-semibold">Date</h3>
      <div className="flex flex-wrap gap-2">
        {monthChip('This month', current)}
        {monthChip('Last month', previous)}
      </div>
      <div className="mt-3 grid grid-cols-2 items-start gap-2">
        <Field label="From">
          {(props) => (
            <TextInput
              {...props}
              type="date"
              value={from ?? ''}
              onChange={(event) => onChange({ from: event.target.value })}
            />
          )}
        </Field>
        <Field label="To" error={isBackwards ? 'This is before the From date' : undefined}>
          {(props) => (
            <TextInput
              {...props}
              type="date"
              value={to ?? ''}
              onChange={(event) => onChange({ to: event.target.value })}
            />
          )}
        </Field>
      </div>
    </section>
  )
}
