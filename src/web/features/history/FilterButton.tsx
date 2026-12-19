import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import type { useFilters } from '../../hooks'
import { FilterSheet, IconButton } from '../../ui'
import { DateFilter } from './DateFilter'
import { TypeFilter } from './TypeFilter'

export function FilterButton({ filtering }: { filtering: ReturnType<typeof useFilters> }) {
  const [open, setOpen] = useState(false)
  const { filters, groups, activeCount, set } = filtering

  return (
    <>
      <div className="relative">
        <IconButton
          label={activeCount > 0 ? `Filters, ${activeCount} active` : 'Filters'}
          variant="field"
          active={activeCount > 0}
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontal aria-hidden className="size-5" />
        </IconButton>
        {activeCount > 0 ? (
          <span
            aria-hidden
            className="pointer-events-none absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-accent text-caption font-semibold text-on-accent"
          >
            {activeCount}
          </span>
        ) : null}
      </div>
      <FilterSheet
        open={open}
        onClose={() => setOpen(false)}
        groups={groups}
        // Clears what this sheet shows. The search box is outside it and keeps its text.
        onClear={() =>
          set({
            type: null,
            categoryId: null,
            merchant: null,
            via: null,
            paymentMethodId: null,
            from: null,
            to: null,
          })
        }
      >
        <DateFilter from={filters.from} to={filters.to} onChange={set} />
        <TypeFilter value={filters.type} onChange={(type) => set({ type })} />
      </FilterSheet>
    </>
  )
}
