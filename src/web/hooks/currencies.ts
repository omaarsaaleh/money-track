export const COMMON_CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED', 'KWD']

const names = new Intl.DisplayNames('en', { type: 'currency' })

/** "EGP, Egyptian Pound" */
export function describeCurrency(code: string): string {
  return `${code}, ${names.of(code)}`
}
