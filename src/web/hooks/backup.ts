import { isBackupDue } from '../../core/domain/backup-reminder'
import { exportData, importData } from '../../core/services/backup'
import { useData, type Data } from './data'
import { useServices } from './services'
import { localToday, toLocalDate, useToday } from './today'

export type BackupFile = {
  name: string
  text: string
  exportedAt: string
  /** The data on screen when the file was made. */
  madeFrom: Data
}

export function useBackup() {
  const { storage, settings: settingsService } = useServices()
  const data = useData()
  const { lastExportAt } = data.settings
  // Reading the day here re-checks the reminder when the date changes.
  const today = useToday()

  return {
    isDue: isBackupDue(data.entries, lastExportAt, today),
    lastExportDate: lastExportAt && toLocalDate(new Date(lastExportAt)),
    exportFile: async (): Promise<BackupFile> => {
      // Taken before reading, so entries added later still count as not backed up.
      const now = new Date()
      return {
        name: `money-track-${localToday()}.json`,
        text: await exportData(storage, now),
        exportedAt: now.toISOString(),
        madeFrom: data,
      }
    },
    /** False once any entry or setting has changed since the file was made. */
    isUpToDate: ({ madeFrom }: BackupFile) => madeFrom === data,
    /** Call only after the file was really saved or shared. */
    markExported: (exportedAt: string) => settingsService.markExported(exportedAt),
    importText: (text: string) => importData(storage, text),
  }
}
