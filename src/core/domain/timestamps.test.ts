import { expect, it } from 'vitest'
import { timeAfter } from './timestamps'

it.each([
  ['the clock moved on', '2026-12-19T09:00:00.000Z', '2026-12-19T10:00:00.000Z'],
  ['the clock stands still', '2026-12-19T10:00:00.000Z', '2026-12-19T10:00:00.001Z'],
  ['the clock moved back', '2026-12-19T12:00:00.000Z', '2026-12-19T12:00:00.001Z'],
])('is later than the previous time when %s', (_, previous, expected) => {
  expect(timeAfter(previous, new Date('2026-12-19T10:00:00.000Z'))).toBe(expected)
})
