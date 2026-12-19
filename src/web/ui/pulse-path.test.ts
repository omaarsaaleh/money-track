import { expect, it } from 'vitest'
import { pulsePath } from './pulse-path'

const options = { baseline: 100, height: 50, left: 0, step: 10 }

it('is a flat line when nothing was spent', () => {
  expect(pulsePath([0, 0, 0], options)).toBe('M0 100L20 100')
})

it('rises on the day that has spending', () => {
  expect(pulsePath([0, 0.5, 0], options)).toBe(
    'M0 100L5.8 100Q8.8 100 10 75Q11.2 100 14.2 100L20 100',
  )
})
