import { useMonths, useToday, type useFilters } from '../../hooks'
import { dateRangeLabel } from './date-range'
import { RemovableChip } from './RemovableChip'

/** Every filter in use, each removed with one tap. */
export function ActiveFilters({ filtering }: { filtering: ReturnType<typeof useFilters> }) {
  const { filters, groups, set } = filtering
  const { type, from, to } = filters
  const months = useMonths()
  const today = useToday()

  return (
    <div role="group" aria-label="Active filters" className="flex flex-wrap gap-2">
      {from || to ? (
        <RemovableChip
          label={dateRangeLabel({ from, to }, months, today)}
          onRemove={() => set({ from: null, to: null })}
        />
      ) : null}
      {type ? (
        <RemovableChip
          label={type === 'income' ? 'Income' : 'Spending'}
          onRemove={() => set({ type: null })}
        />
      ) : null}
      {groups.map(({ label, options, value, onChange }) => {
        if (value === null) return null
        const chosen = options.find((option) => option.value === value)?.label ?? value
        return (
          <RemovableChip
            key={label}
            // "Talabat" could be a merchant as well.
            label={label === 'Via' ? `via ${chosen}` : chosen}
            onRemove={() => onChange(null)}
          />
        )
      })}
    </div>
  )
}
