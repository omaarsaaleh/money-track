import { useNavigate } from 'react-router'
import { Button, EmptyState, Screen } from '../../ui'

export function EntryNotFound() {
  const navigate = useNavigate()

  return (
    <Screen title="Edit entry">
      <EmptyState
        title="This entry is not here"
        body="It may have been deleted. Your other entries are in History."
        action={
          <Button onClick={() => void navigate('/history', { replace: true })}>
            Go to History
          </Button>
        }
      />
    </Screen>
  )
}
