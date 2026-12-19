import { expect, test } from 'vitest'
import { dateRangeLabel } from './date-range'

const months = {
  current: { start: '2026-12-01', end: '2026-12-31' },
  previous: { start: '2026-11-01', end: '2026-11-30' },
}

test.each([
  ['2026-12-01', '2026-12-31', 'This month'],
  ['2026-11-01', '2026-11-30', 'Last month'],
  ['2026-12-01', '2026-12-12', 'Tue 1 Dec – Sat 12 Dec'],
  ['2026-12-12', '2026-12-12', 'Sat 12 Dec'],
  ['2026-12-12', undefined, 'From Sat 12 Dec'],
  [undefined, '2026-12-12', 'Until Sat 12 Dec'],
])('%s to %s is "%s"', (from, to, expected) => {
  expect(dateRangeLabel({ from, to }, months, '2026-12-19')).toBe(expected)
})
