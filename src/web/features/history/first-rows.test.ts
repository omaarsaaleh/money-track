import { expect, test } from 'vitest'
import type { Day } from '../../../core/domain/days'
import { firstRows } from './first-rows'
import { anEntry } from './test-data'

const aDay = (date: string, count: number): Day => ({
  date,
  entries: Array.from({ length: count }, () => anEntry({ date })),
  summary: { spent: count * 100, income: 0, left: 0 },
})

test('stops at the limit and keeps the total of a day that is cut short', () => {
  const shown = firstRows([aDay('2026-12-19', 3), aDay('2026-12-18', 5), aDay('2026-12-17', 1)], 5)
  expect(shown.map((day) => day.entries.length)).toEqual([3, 2])
  expect(shown[1]?.summary.spent).toBe(500)
})
