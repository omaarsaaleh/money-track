import { describe, expect, it } from 'vitest'
import { formatAmount, parseAmount } from './money'

describe('parseAmount', () => {
  it.each([
    ['125.50', 'EGP', 12550],
    ['125.5', 'EGP', 12550],
    ['125', 'EGP', 12500],
    ['.5', 'EGP', 50],
    ['1,250.75', 'EGP', 125075],
    ['4.250', 'KWD', 4250],
    ['500', 'JPY', 500],
  ])('reads %s %s as %i', (text, currency, expected) => {
    expect(parseAmount(text, currency)).toBe(expected)
  })

  it('has no rounding errors', () => {
    expect(parseAmount('1.15', 'EGP')).toBe(115)
    expect(parseAmount('8.29', 'EGP')).toBe(829)
  })

  it.each(['', '.', '0', '0.00', '-5', 'abc', '1.2.3', '12,50', '1.999', '99999999999999999'])(
    'rejects "%s"',
    (text) => {
      expect(parseAmount(text, 'EGP')).toBeNull()
    },
  )
})

describe('formatAmount', () => {
  it('shows decimals only when needed', () => {
    expect(formatAmount(1438000, 'EGP')).toBe('14,380')
    expect(formatAmount(12550, 'EGP')).toBe('125.50')
    expect(formatAmount(5, 'EGP')).toBe('0.05')
  })

  it('uses the decimals of the currency', () => {
    expect(formatAmount(4250, 'KWD')).toBe('4.250')
    expect(formatAmount(500, 'JPY')).toBe('500')
  })
})
