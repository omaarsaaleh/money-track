import { describe, expect, it } from 'vitest'
import { anEntry } from '../testing'
import { isBackupDue } from './backup-reminder'

const today = '2026-12-31'
const daysAgo30 = '2026-12-01T23:59:59.999Z'
const daysAgo29 = '2026-12-02T00:00:00.000Z'
const recent = '2026-12-30T10:00:00.000Z'

describe('isBackupDue after an export', () => {
  it('is due after 30 days when something changed', () => {
    expect(isBackupDue([anEntry({ updatedAt: recent })], daysAgo30, today)).toBe(true)
    expect(isBackupDue([anEntry({ updatedAt: recent })], daysAgo29, today)).toBe(false)
  })

  it('counts a delete as a change', () => {
    const deleted = anEntry({ updatedAt: recent, deletedAt: recent })
    expect(isBackupDue([deleted], daysAgo30, today)).toBe(true)
  })

  it('is not due when nothing changed', () => {
    expect(isBackupDue([anEntry({ updatedAt: daysAgo30 })], daysAgo30, today)).toBe(false)
  })
})

describe('isBackupDue without any export', () => {
  it('is due 30 days after the oldest entry was created', () => {
    const entries = [anEntry({ createdAt: recent }), anEntry({ createdAt: daysAgo30 })]
    expect(isBackupDue(entries, undefined, today)).toBe(true)
    expect(isBackupDue([anEntry({ createdAt: daysAgo29 })], undefined, today)).toBe(false)
  })

  it('is not due without entries', () => {
    expect(isBackupDue([], undefined, today)).toBe(false)
  })
})
