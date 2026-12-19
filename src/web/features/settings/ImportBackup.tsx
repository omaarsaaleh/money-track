import { useRef, useState, type ChangeEvent } from 'react'
import { Download } from 'lucide-react'
import { InvalidBackupError, useBackup } from '../../hooks'
import { Button, ErrorText, Sheet } from '../../ui'
import { describeImport } from './describe-import'

export function ImportBackup() {
  const { importText } = useBackup()
  const inputRef = useRef<HTMLInputElement>(null)
  const isImporting = useRef(false)
  const [file, setFile] = useState<File>()
  const [result, setResult] = useState<string>()
  const [error, setError] = useState<string>()

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    // Without this, picking the same file again would do nothing.
    event.target.value = ''
    if (!picked) return
    setResult(undefined)
    setError(undefined)
    setFile(picked)
  }

  async function confirm(picked: File) {
    if (isImporting.current) return
    isImporting.current = true
    try {
      setResult(describeImport(await importText(await picked.text())))
    } catch (cause) {
      if (cause instanceof InvalidBackupError) {
        setError(`${cause.message}. Nothing was imported.`)
      } else {
        console.error(cause)
        setError('The file could not be imported. Try again.')
      }
    } finally {
      isImporting.current = false
      setFile(undefined)
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        className="hidden"
        onChange={pick}
      />
      <Button full variant="secondary" onClick={() => inputRef.current?.click()}>
        <Download aria-hidden="true" className="size-5" />
        Import a backup
      </Button>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {/* Always on the page, because screen readers only announce changes to a known region. */}
      <p role="status" className="text-label empty:hidden">
        {result}
      </p>
      <Sheet
        open={file !== undefined}
        onClose={() => {
          if (!isImporting.current) setFile(undefined)
        }}
        title="Import this backup?"
      >
        {file ? (
          <div className="flex flex-col gap-3">
            <p className="font-medium wrap-anywhere">{file.name}</p>
            <p className="text-pretty text-muted">
              Its entries are added to the ones on this phone. If an entry is in both places, the
              newest version is kept.
            </p>
            <p className="text-pretty text-muted">
              Entries deleted more recently in the file are removed here too. Settings, such as
              category names, can also change.
            </p>
            <div className="mt-2 flex flex-col gap-3">
              <Button full onClick={() => confirm(file)}>
                Import
              </Button>
              <Button full variant="secondary" onClick={() => setFile(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </>
  )
}
