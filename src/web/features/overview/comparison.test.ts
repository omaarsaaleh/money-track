import { expect, test } from 'vitest'
import { describeComparison, describeLater } from './comparison'

const thisMonth = {
  comparedWith: { start: '2026-11-01', end: '2026-11-19' },
  isCurrentMonth: true,
  isFiltered: false,
  currency: 'EGP',
  today: '2026-12-19',
}
const november = {
  ...thisMonth,
  comparedWith: { start: '2026-10-01', end: '2026-10-31' },
  isCurrentMonth: false,
}

test.each([
  [thisMonth, 1438000, 1310000, '1,280 more than by 19 Nov'],
  [thisMonth, 1000, 1550, '5.50 less than by 19 Nov'],
  [thisMonth, 1000, 1000, 'The same as by 19 Nov'],
  [thisMonth, 1000, 0, 'Nothing spent last month by 19 Nov'],
  [november, 1000, 3000, '20 less than October'],
  [november, 1000, 1000, 'The same as October'],
  [november, 1000, 0, 'Nothing spent the month before'],
  [{ ...thisMonth, isFiltered: true }, 1000, 0, 'Nothing matching by 19 Nov'],
  [{ ...november, isFiltered: true }, 1000, 0, 'Nothing matching the month before'],
])('describes the difference (%#)', (month, spent, previousSpent, expected) => {
  expect(describeComparison({ ...month, spent, previousSpent })).toBe(expected)
})

test('adds the year when the day was last year', () => {
  const january = {
    ...thisMonth,
    comparedWith: { start: '2026-12-01', end: '2026-12-05' },
    today: '2027-01-05',
  }
  expect(describeComparison({ ...january, spent: 200, previousSpent: 100 })).toBe(
    '1 more than by 5 Dec 2026',
  )
})

test('mentions spending dated after today, and only then', () => {
  expect(describeLater(110000, 40000, 'EGP')).toBe('Includes 700 dated later')
  expect(describeLater(40000, 40000, 'EGP')).toBeUndefined()
})
