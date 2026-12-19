import { useLocation } from 'react-router'
import { useFilters, useHistory } from '../../hooks'
import { Screen } from '../../ui'
import { ActiveFilters } from './ActiveFilters'
import { DayList } from './DayList'
import { FilterButton } from './FilterButton'
import { LIST_ID } from './list-focus'
import { NoEntries } from './NoEntries'
import { ResultSummary } from './ResultSummary'
import { SearchBox } from './SearchBox'

export default function HistoryScreen() {
  const { search: address } = useLocation()
  const filtering = useFilters()
  const { filters, activeCount, set, clear } = filtering
  const history = useHistory(filters)

  return (
    <Screen title="History">
      {/* Keeps entries from showing behind the phone's status bar while scrolling. */}
      <div className="fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] bg-page" />
      <div className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 -my-2 flex items-center gap-2 bg-page px-4 py-2">
        <SearchBox value={filters.search ?? ''} onChange={(search) => set({ search })} />
        <FilterButton filtering={filtering} />
      </div>
      {activeCount > 0 ? <ActiveFilters filtering={filtering} /> : null}
      <div
        id={LIST_ID}
        role="group"
        aria-label="Entries"
        tabIndex={-1}
        className="flex flex-col outline-none"
      >
        {history.count > 0 ? (
          <>
            {address ? <ResultSummary count={history.count} summary={history.summary} /> : null}
            {/* A new address starts a new list from the top. */}
            <DayList key={address} address={address} history={history} />
          </>
        ) : (
          <NoEntries
            hasSearch={filters.search !== undefined}
            hasFilters={activeCount > 0}
            onClear={clear}
          />
        )}
      </div>
    </Screen>
  )
}
