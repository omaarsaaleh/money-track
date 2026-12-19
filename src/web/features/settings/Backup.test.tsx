// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Entry } from '../../../core/domain/entry'
import type { Settings } from '../../../core/domain/settings'
import type { DataStorage } from '../../../core/storage/repository'
import { addFakeDialogs } from '../../testing'
import { renderSettings, sampleEntry } from './render-with-data'

const downloads: { name: string; blob: Blob }[] = []

beforeEach(() => {
  addFakeDialogs()
  downloads.length = 0
  let blob: Blob
  URL.createObjectURL = (made) => {
    blob = made as Blob
    return 'blob:backup'
  }
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push({ name: this.download, blob })
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
})

function fakeSharing(canShare = true) {
  const share = vi.fn<(data: ShareData) => Promise<void>>(async () => {})
  Object.defineProperty(navigator, 'share', { value: share, configurable: true })
  Object.defineProperty(navigator, 'canShare', { value: () => canShare, configurable: true })
  return share
}

const refuse = (name: string) => new DOMException('Not shared', name)
const button = (name: string) => screen.getByRole('button', { name })
const exportBackup = () => userEvent.click(button('Export a backup'))

describe('export', () => {
  it('shares the file and shows the export date', async () => {
    const share = fakeSharing()
    const storage = await renderSettings([sampleEntry()])
    expect(screen.getByText('None yet')).toBeTruthy()

    await exportBackup()

    expect(await screen.findByText('Today')).toBeTruthy()
    expect(screen.getByText('Backup exported')).toBeTruthy()
    const [file] = share.mock.calls[0]![0].files!
    const backup = JSON.parse(await file!.text())
    expect(file!.name).toMatch(/^money-track-\d{4}-\d\d-\d\d\.json$/)
    expect(backup.entries).toEqual([sampleEntry()])
    // The moment the file was made, so later entries still count as not backed up.
    expect((await storage.settings.get()).lastExportAt).toBe(backup.exportedAt)
    expect(downloads).toEqual([])
  })

  it('treats a cancelled share as nothing happened', async () => {
    const share = fakeSharing()
    share.mockRejectedValue(refuse('AbortError'))
    const storage = await renderSettings([sampleEntry()])

    await exportBackup()

    await waitFor(() => expect(share).toHaveBeenCalledOnce())
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('None yet')).toBeTruthy()
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()
    expect(downloads).toEqual([])
  })

  it('asks for a second tap when the phone blocks a late share', async () => {
    const share = fakeSharing()
    share.mockRejectedValueOnce(refuse('NotAllowedError'))
    const storage = await renderSettings([sampleEntry()])

    await exportBackup()
    const save = await screen.findByRole('button', { name: 'Save the file' })
    expect(screen.queryByRole('alert')).toBeNull()
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()

    // Safari blocks it again unless sharing starts during the tap itself.
    save.click()
    expect(share).toHaveBeenCalledTimes(2)

    expect(await screen.findByText('Today')).toBeTruthy()
    expect(button('Export a backup')).toBeTruthy()
  })

  it('offers a download when sharing fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fakeSharing().mockRejectedValue(refuse('DataError'))
    const storage = await renderSettings([sampleEntry()])

    await exportBackup()

    expect((await screen.findByRole('alert')).textContent).toContain('could not be shared')
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()

    await userEvent.click(button('Download it instead'))

    expect(await screen.findByText('Was the file saved?')).toBeTruthy()
    expect(downloads).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each([
    ['is missing', () => {}],
    ['does not accept files', () => void fakeSharing(false)],
  ])('downloads the file when sharing %s, and asks if it was saved', async (_case, setUp) => {
    setUp()
    const storage = await renderSettings([sampleEntry()])

    await exportBackup()

    expect(await screen.findByText('Was the file saved?')).toBeTruthy()
    expect(downloads).toHaveLength(1)
    expect(downloads[0]!.name).toMatch(/\.json$/)
    const backup = JSON.parse(await downloads[0]!.blob.text())
    expect(backup.entries).toEqual([sampleEntry()])
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()

    await userEvent.click(button('Yes, it is saved'))

    expect(await screen.findByText('Today')).toBeTruthy()
    expect((await storage.settings.get()).lastExportAt).toBe(backup.exportedAt)
  })

  it('stays not exported when the download was not saved', async () => {
    const storage = await renderSettings([sampleEntry()])
    await exportBackup()
    await userEvent.click(await screen.findByRole('button', { name: 'No' }))

    expect(button('Export a backup')).toBeTruthy()
    expect(screen.getByText('None yet')).toBeTruthy()
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()
  })

  it.each([
    ['an entry', (storage: DataStorage) => storage.entries.save([sampleEntry({ id: 'new' })])],
    [
      'a setting',
      (storage: DataStorage) => storage.settings.update((old) => ({ ...old, monthStartDay: 9 })),
    ],
  ])('drops a waiting file when %s changes', async (_case, change) => {
    const share = fakeSharing()
    share.mockRejectedValueOnce(refuse('NotAllowedError'))
    const storage = await renderSettings([sampleEntry()])
    await exportBackup()
    await screen.findByRole('button', { name: 'Save the file' })

    await act(() => change(storage))
    await exportBackup()

    await screen.findByText('Today')
    const backup = JSON.parse(await share.mock.calls[1]![0].files![0]!.text())
    expect(backup.entries).toEqual(await storage.entries.list())
    expect(backup.settings.monthStartDay).toBe((await storage.settings.get()).monthStartDay)
  })

  it('shares once when tapped twice', async () => {
    const share = fakeSharing()
    await renderSettings([sampleEntry()])
    await act(async () => {
      fireEvent.click(button('Export a backup'))
      fireEvent.click(button('Export a backup'))
    })
    await screen.findByText('Today')
    expect(share).toHaveBeenCalledOnce()
  })

  it('lets the owner go on when the phone never reports how sharing ended', async () => {
    const share = fakeSharing()
    share.mockReturnValueOnce(new Promise(() => {}))
    const storage = await renderSettings([sampleEntry()])
    await exportBackup()
    expect(await screen.findByRole('button', { name: 'Exporting…' })).toBeTruthy()

    fireEvent(document, new Event('visibilitychange', { bubbles: true }))

    const question = { timeout: 3000 }
    expect(await screen.findByText('Was the file saved?', {}, question)).toBeTruthy()
    expect((await storage.settings.get()).lastExportAt).toBeUndefined()

    await userEvent.click(button('No'))
    await exportBackup()
    expect(await screen.findByText('Today')).toBeTruthy()
    expect(share).toHaveBeenCalledTimes(2)
  })

  it('still counts a share that is reported late', async () => {
    const share = fakeSharing()
    let report = () => {}
    share.mockReturnValueOnce(new Promise((resolve) => (report = resolve)))
    await renderSettings([sampleEntry()])
    await exportBackup()
    fireEvent(window, new Event('focus'))
    await screen.findByText('Was the file saved?', {}, { timeout: 3000 })

    await act(async () => report())

    expect(await screen.findByText('Today')).toBeTruthy()
    expect(screen.queryByText('Was the file saved?')).toBeNull()
  })
})

describe('import', () => {
  const backupOf = async (entries: Entry[], changes: Partial<Settings> = {}) => {
    const storage = await renderSettings(entries)
    const settings = { ...(await storage.settings.get()), ...changes }
    cleanup()
    const exportedAt = '2026-12-02T00:00:00.000Z'
    return new File([JSON.stringify({ version: 1, exportedAt, entries, settings })], 'old.json')
  }
  const pick = (file: File) => userEvent.upload(screen.getByLabelText('Backup file'), file)
  const confirm = async () => userEvent.click(await screen.findByRole('button', { name: 'Import' }))

  it('adds and updates entries after confirming, also for the same file twice', async () => {
    const file = await backupOf([
      sampleEntry({ note: 'Newer', updatedAt: '2026-12-02T00:00:00.000Z' }),
      sampleEntry({ id: 'b' }),
    ])
    const storage = await renderSettings([sampleEntry(), sampleEntry({ id: 'c' })])

    await pick(file)
    expect(screen.getByText(/removed here too/)).toBeTruthy()
    expect(await storage.entries.list()).toHaveLength(2)
    await confirm()

    expect(await screen.findByText('Import finished. 1 entry added. 1 entry updated.')).toBeTruthy()
    expect((await storage.entries.list()).map(({ id }) => id).sort()).toEqual(['a', 'b', 'c'])

    await pick(file)
    await confirm()
    expect(await screen.findByText(/already up to date/)).toBeTruthy()
  })

  it('says when entries were removed and settings changed', async () => {
    const later = '2026-12-03T00:00:00.000Z'
    const file = await backupOf([sampleEntry({ deletedAt: later, updatedAt: later })], {
      monthStartDay: 25,
      updatedAt: later,
    })
    await renderSettings([sampleEntry()])
    await pick(file)
    await confirm()
    const message =
      'Import finished. 1 entry removed, to match the file. Some of your settings changed too.'
    expect(await screen.findByText(message)).toBeTruthy()
  })

  it('changes nothing when cancelled', async () => {
    const file = await backupOf([sampleEntry()])
    const storage = await renderSettings()

    await pick(file)
    await userEvent.click(button('Cancel'))

    expect(await storage.entries.list()).toEqual([])
  })

  it('says what is wrong with a file', async () => {
    await renderSettings()
    await pick(new File(['hello'], 'photo.json'))
    await confirm()
    expect((await screen.findByRole('alert')).textContent).toBe(
      'This file is not a money-track backup. Nothing was imported.',
    )
  })
})
