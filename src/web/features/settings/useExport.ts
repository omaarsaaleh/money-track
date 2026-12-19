import { useEffect, useRef, useState } from 'react'
import { useBackup, type BackupFile } from '../../hooks'
import { useToast } from '../../ui'
import { canShareFile, downloadFile, shareFile } from './share-file'

type ExportStep =
  | { name: 'start'; error?: string }
  | { name: 'preparing' }
  | { name: 'sharing'; backup: BackupFile }
  /** The phone wants a new tap before it shares the file. */
  | { name: 'ready'; backup: BackupFile }
  | { name: 'share-failed'; backup: BackupFile }
  /** Only the owner can tell whether the file was saved. */
  | { name: 'ask'; backup: BackupFile }

/** Signs that the share window is gone. Some phones never report how sharing ended. */
const BACK_IN_APP = ['visibilitychange', 'focus', 'pointerdown']
const SHARE_REPORT_MS = 1000

export function useExport() {
  const { exportFile, isUpToDate, markExported } = useBackup()
  const showToast = useToast()
  const isBusy = useRef(false)
  const lastRun = useRef(0)
  const [latestStep, setStep] = useState<ExportStep>({ name: 'start' })

  // A file made before the latest change no longer holds everything.
  const isOutdated =
    (latestStep.name === 'ready' || latestStep.name === 'share-failed') &&
    !isUpToDate(latestStep.backup)
  const step: ExportStep = isOutdated ? { name: 'start' } : latestStep

  const sharing = latestStep.name === 'sharing' ? latestStep.backup : undefined
  useEffect(() => {
    if (!sharing) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const stopWaiting = () => {
      if (document.visibilityState === 'hidden') return
      clearTimeout(timer)
      timer = setTimeout(() => {
        isBusy.current = false
        setStep({ name: 'ask', backup: sharing })
      }, SHARE_REPORT_MS)
    }
    BACK_IN_APP.forEach((event) => window.addEventListener(event, stopWaiting))
    return () => {
      clearTimeout(timer)
      BACK_IN_APP.forEach((event) => window.removeEventListener(event, stopWaiting))
    }
  }, [sharing])

  /** Runs one action at a time. `action` returns the next step. */
  async function run(action: (isLatest: () => boolean) => Promise<ExportStep>) {
    if (isBusy.current) return
    isBusy.current = true
    const id = ++lastRun.current
    const isLatest = () => id === lastRun.current
    let next: ExportStep
    try {
      next = await action(isLatest)
    } catch (error) {
      console.error(error)
      next = { name: 'start', error: 'The backup file could not be made. Nothing was exported.' }
    }
    // A share that ends after the owner has moved on has nothing more to say.
    if (!isLatest()) return
    isBusy.current = false
    setStep(next)
  }

  async function share(isLatest: () => boolean): Promise<ExportStep> {
    const isSecondTap = step.name === 'ready'
    // No waiting before sharing when the file is already there, or Safari blocks it again.
    const backup = isSecondTap ? step.backup : await prepare()
    const file = toFile(backup)
    if (!canShareFile(file)) {
      downloadFile(file)
      return { name: 'ask', backup }
    }
    setStep({ name: 'sharing', backup })
    const result = await shareFile(file)
    if (result === 'shared' && isLatest()) return finish(backup)
    if (result === 'needs-new-tap' && !isSecondTap) return { name: 'ready', backup }
    if (result === 'needs-new-tap' || result === 'failed') return { name: 'share-failed', backup }
    return { name: 'start' }
  }

  function prepare() {
    setStep({ name: 'preparing' })
    return exportFile()
  }

  async function finish({ exportedAt }: BackupFile): Promise<ExportStep> {
    try {
      await markExported(exportedAt)
    } catch (error) {
      console.error(error)
      return { name: 'start', error: 'The export date was not saved. Export again to be safe.' }
    }
    showToast({ message: 'Backup exported' })
    return { name: 'start' }
  }

  return {
    step,
    share: () => run(share),
    download: (backup: BackupFile) =>
      run(async () => {
        downloadFile(toFile(backup))
        return { name: 'ask', backup }
      }),
    confirmSaved: (backup: BackupFile) => run(() => finish(backup)),
    startOver: () => setStep({ name: 'start' }),
  }
}

function toFile({ name, text }: BackupFile): File {
  return new File([text], name, { type: 'application/json' })
}
