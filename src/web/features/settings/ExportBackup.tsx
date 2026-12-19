import { Share } from 'lucide-react'
import { Button, ErrorText } from '../../ui'
import { useExport } from './useExport'

export function ExportBackup() {
  const { step, share, download, confirmSaved, startOver } = useExport()

  if (step.name === 'ask') {
    return (
      <div className="flex flex-col gap-3">
        <div role="status">
          <p className="font-medium">Was the file saved?</p>
          <p className="text-label text-pretty wrap-anywhere text-muted">
            Look for {step.backup.name} before you answer.
          </p>
        </div>
        <Button full onClick={() => confirmSaved(step.backup)}>
          Yes, it is saved
        </Button>
        <Button full variant="secondary" onClick={startOver}>
          No
        </Button>
      </div>
    )
  }

  const isBusy = step.name === 'preparing' || step.name === 'sharing'
  const error =
    step.name === 'share-failed'
      ? 'The file could not be shared. Nothing was exported.'
      : step.name === 'start'
        ? step.error
        : undefined

  return (
    <div className="flex flex-col gap-3">
      {step.name === 'ready' ? (
        <p role="status" className="text-label">
          Your file is ready. Tap once more to save it.
        </p>
      ) : null}
      <Button full onClick={share} aria-busy={isBusy} className={isBusy ? 'opacity-70' : ''}>
        <Share aria-hidden="true" className="size-5" />
        {isBusy ? 'Exporting…' : step.name === 'ready' ? 'Save the file' : 'Export a backup'}
      </Button>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {step.name === 'share-failed' ? (
        <Button full variant="secondary" onClick={() => download(step.backup)}>
          Download it instead
        </Button>
      ) : null}
    </div>
  )
}
