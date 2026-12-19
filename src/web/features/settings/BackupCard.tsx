import { formatDay, useBackup, useToday } from '../../hooks'
import { ExportBackup } from './ExportBackup'
import { ImportBackup } from './ImportBackup'
import { SettingsCard } from './SettingsCard'

export function BackupCard() {
  const { lastExportDate } = useBackup()
  const today = useToday()

  return (
    <SettingsCard
      title="Backup"
      about="Your entries are only on this phone. If it is lost or the app is deleted, an export is the only way to get them back."
    >
      <p className="flex flex-wrap justify-between gap-x-3 font-medium">
        <span>Last export</span>
        <span>{lastExportDate ? formatDay(lastExportDate, today) : 'None yet'}</span>
      </p>
      <ExportBackup />
      <ImportBackup />
    </SettingsCard>
  )
}
