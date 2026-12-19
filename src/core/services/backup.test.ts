import { describe, expect, it } from 'vitest'
import { createMemoryRepository } from '../storage/memory'
import { anEntry } from '../testing'
import { exportData, importData, InvalidBackupError } from './backup'

const now = new Date('2026-12-19T10:00:00.000Z')
const older = '2026-12-01T10:00:00.000Z'
const newer = '2026-12-10T10:00:00.000Z'

describe('backup', () => {
  it('gives back exactly the same data', async () => {
    const entries = [
      anEntry({ id: 'a', merchant: 'Subway', via: 'Talabat', note: 'شاورما 🥙' }),
      anEntry({ id: 'b', currency: 'USD', amount: 2000, amountInMain: 98000 }),
      anEntry({ id: 'c', deletedAt: newer }),
      anEntry({ id: 'd', refundedAt: newer }),
    ]
    const text = await exportData(createMemoryRepository(entries), now)
    const restored = createMemoryRepository()

    expect(await importData(restored, text)).toBe(4)
    expect(await restored.list()).toEqual(entries)
  })

  it('keeps the most recently updated version of an entry', async () => {
    const text = await exportData(
      createMemoryRepository([
        anEntry({ id: 'a', note: 'from backup', updatedAt: older }),
        anEntry({ id: 'b', note: 'from backup', updatedAt: newer }),
      ]),
      now,
    )
    const repository = createMemoryRepository([
      anEntry({ id: 'a', note: 'on device', updatedAt: newer }),
      anEntry({ id: 'b', note: 'on device', updatedAt: older }),
      anEntry({ id: 'c', note: 'on device' }),
    ])

    expect(await importData(repository, text)).toBe(1)
    const notes = (await repository.list()).map(({ id, note }) => [id, note])
    expect(notes).toEqual([
      ['a', 'on device'],
      ['b', 'from backup'],
      ['c', 'on device'],
    ])
  })

  it.each([
    ['text that is not JSON', 'hello'],
    ['another kind of file', '{"name":"other"}'],
    ['an unknown version', '{"version":99,"entries":[]}'],
    ['a broken entry', JSON.stringify({ version: 1, entries: [anEntry(), { id: 'x' }] })],
    ['a wrong amount', JSON.stringify({ version: 1, entries: [anEntry({ amount: 1.5 })] })],
  ])('rejects %s and changes nothing', async (_, text) => {
    const repository = createMemoryRepository()
    await expect(importData(repository, text)).rejects.toThrow(InvalidBackupError)
    expect(await repository.list()).toEqual([])
  })
})
