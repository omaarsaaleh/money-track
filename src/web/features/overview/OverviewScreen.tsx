import { useState } from 'react'
import { Settings, SlidersHorizontal } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useBackup, useEntries, useFilters } from '../../hooks'
import { Button, EmptyState, FilterSheet, IconButton, Screen } from '../../ui'
import { BackupNotice } from './BackupNotice'
import { FilterNotice } from './FilterNotice'
import { MonthOverview } from './MonthOverview'

export default function OverviewScreen() {
  const navigate = useNavigate()
  const entries = useEntries()
  const { filters, groups, set } = useFilters()
  const { isDue } = useBackup()
  const [isFiltering, setIsFiltering] = useState(false)

  const activeNames = groups.flatMap(({ options, value }) =>
    options.filter((option) => option.value === value).map(({ label }) => label),
  )
  // Entries are sorted newest first.
  const firstDate = entries.at(-1)?.date

  const clearFilters = () =>
    set({ categoryId: null, merchant: null, via: null, paymentMethodId: null })

  return (
    <Screen
      title="Overview"
      actions={
        <>
          {firstDate ? (
            <IconButton
              label="Filters"
              active={activeNames.length > 0}
              onClick={() => setIsFiltering(true)}
            >
              <SlidersHorizontal aria-hidden="true" className="size-6" />
            </IconButton>
          ) : null}
          <IconButton label="Settings" onClick={() => navigate('/settings')}>
            <Settings aria-hidden="true" className="size-6" />
          </IconButton>
        </>
      }
    >
      {activeNames.length > 0 ? <FilterNotice names={activeNames} onClear={clearFilters} /> : null}
      {firstDate ? (
        <MonthOverview
          filters={filters}
          firstDate={firstDate}
          isFiltered={activeNames.length > 0}
          notice={isDue ? <BackupNotice /> : null}
        />
      ) : (
        <EmptyState
          title="Nothing here yet"
          body="Add what you spend, and this screen shows how much and on what."
          action={<Button onClick={() => navigate('/')}>Add an entry</Button>}
        />
      )}
      <FilterSheet
        open={isFiltering}
        onClose={() => setIsFiltering(false)}
        groups={groups}
        onClear={clearFilters}
      />
    </Screen>
  )
}
