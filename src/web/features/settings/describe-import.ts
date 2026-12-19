import type { ImportResult } from '../../../core/services/backup'
import { formatEntryCount } from '../../hooks'

export function describeImport(result: ImportResult): string {
  const { added, updated, removed, settingsChanged } = result
  const sentences = [
    added > 0 && `${formatEntryCount(added)} added.`,
    updated > 0 && `${formatEntryCount(updated)} updated.`,
    removed > 0 && `${formatEntryCount(removed)} removed, to match the file.`,
    settingsChanged && 'Some of your settings changed too.',
  ].filter((sentence) => sentence !== false)

  if (sentences.length === 0) return 'Import finished. Everything was already up to date.'
  return ['Import finished.', ...sentences].join(' ')
}
