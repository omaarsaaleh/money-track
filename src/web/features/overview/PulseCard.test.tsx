// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { MonthInSeries } from '../../hooks'
import { PulseCard } from './PulseCard'

const summary = { spent: 0, income: 0, left: 0 }
const november: MonthInSeries = {
  period: { start: '2026-11-01', end: '2026-11-30' },
  summary,
  monthsBack: 1,
  days: Array.from({ length: 30 }, () => 0),
}
const december: MonthInSeries = {
  period: { start: '2026-12-01', end: '2026-12-31' },
  summary,
  monthsBack: 0,
  days: [0, 18500, 0],
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 3, 12), toFake: ['Date'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Touches the chart at a place in its own drawing, which is 390 wide and 104 high here. */
function touch(x: number, y: number) {
  render(<PulseCard months={[november, december]} selected={0} currency="EGP" />)
  const chart = screen.getByRole('img')
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 390, 104)
  fireEvent(chart, new MouseEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }))
  return chart
}

test('reads the day that is touched, until the finger leaves', () => {
  const chart = touch(65, 95)
  expect(screen.getByText('185 EGP').parentElement?.textContent).toBe('2 Dec 185 EGP')
  fireEvent.pointerLeave(chart)
  expect(screen.getByText('Touch to read a day')).toBeTruthy()
})

test('reads today when touched past the end of the line', () => {
  touch(380, 95)
  expect(screen.getByText('nothing spent').parentElement?.textContent).toBe('3 Dec nothing spent')
})

test('reads the line just below the finger', () => {
  touch(54, 20)
  expect(screen.getByText('nothing spent').parentElement?.textContent).toBe('1 Nov nothing spent')
})

test('keeps the tallest peak below the line of the month above', () => {
  const chart = touch(54, 20)
  const [above, below] = [...chart.querySelectorAll('path')].map((path) =>
    [...(path.getAttribute('d') ?? '').matchAll(/[ML ][\d.]+ ([\d.]+)/g)].map(([, y]) => Number(y)),
  )
  expect(Math.min(...(below ?? []))).toBeGreaterThan(Math.max(...(above ?? [])))
})
