import { describe, expect, it } from 'vitest'
import { EMPTY_FORM, typedSpending } from './form'

describe('typedSpending', () => {
  it('reads the amount in the main currency, also half typed', () => {
    expect(typedSpending({ ...EMPTY_FORM, amount: '12.5' }, 'EGP')).toBe(1250)
    expect(typedSpending({ ...EMPTY_FORM, amount: '12.' }, 'EGP')).toBe(1200)
  })

  it('reads the cost for another currency', () => {
    const form = { ...EMPTY_FORM, amount: '20', currency: 'USD', cost: '980' }
    expect(typedSpending(form, 'EGP')).toBe(98000)
  })

  it('is 0 for income and for text that is not an amount', () => {
    expect(typedSpending({ ...EMPTY_FORM, type: 'income', amount: '5' }, 'EGP')).toBe(0)
    expect(typedSpending({ ...EMPTY_FORM, amount: '' }, 'EGP')).toBe(0)
  })
})
