import { useNavigate } from 'react-router'
import { useEntries } from '../../hooks'
import { Button, EmptyState } from '../../ui'

type NoEntriesProps = { hasSearch: boolean; hasFilters: boolean; onClear: () => void }

export function NoEntries({ hasSearch, hasFilters, onClear }: NoEntriesProps) {
  const navigate = useNavigate()
  const isFirstRun = useEntries().length === 0

  if (isFirstRun) {
    return (
      <EmptyState
        title="No entries yet"
        body="What you spend and earn will show up here, day by day."
        action={<Button onClick={() => void navigate('/add')}>Add an entry</Button>}
      />
    )
  }
  const used = [hasSearch && 'search', hasFilters && 'filters'].filter(Boolean).join(' and ')
  return (
    <EmptyState
      title="Nothing matches"
      body={hasSearch ? 'Search looks at merchant, via and notes.' : 'Try fewer filters.'}
      action={
        <Button variant="secondary" onClick={onClear}>
          Clear {used}
        </Button>
      }
    />
  )
}
