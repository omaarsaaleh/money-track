const CURRENCIES = new Set(Intl.supportedValuesOf('currency'))

export function isKnownCurrency(currency: string): boolean {
  return CURRENCIES.has(currency)
}

type CurrencyFormat = { decimals: number; formatter: Intl.NumberFormat }

/** Formatters are slow to create, and long lists show thousands of amounts. */
const formats = new Map<string, CurrencyFormat>()

/** Number of decimals a currency uses: EGP 2, KWD 3, JPY 0. */
export function decimalsFor(currency: string): number {
  return formatFor(currency).decimals
}

/**
 * Reads typed text such as "1,250.5" into the smallest unit.
 * Returns null when the text is not a valid positive amount.
 */
export function parseAmount(text: string, currency: string): number | null {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)?(?:\.(\d*))?$/.exec(text.trim())
  if (!match) return null

  const whole = (match[1] ?? '').replaceAll(',', '')
  const fraction = match[2] ?? ''
  const decimals = decimalsFor(currency)
  if (fraction.length > decimals) return null

  // Joining the digits avoids decimal arithmetic, and so rounding errors.
  const amount = Number(whole + fraction.padEnd(decimals, '0'))
  return isValidAmount(amount) ? amount : null
}

const MAX_WHOLE_DIGITS = 12

/**
 * Keeps typed or pasted text a valid amount to read with `parseAmount`: digits and one decimal
 * point, with no more than `decimals` decimals. Commas are thousands separators when they
 * are written that way ("1,250" or "1,250.5"). Otherwise a comma is the decimal point, as some
 * keyboards type one.
 */
export function cleanAmountText(text: string, decimals: number): string {
  const kept = text.replace(/[^\d.,]/g, '')
  const isGrouped = kept.includes('.') || /^\d{1,3}(,\d{3})+$/.test(kept)
  const [whole = '', ...rest] = kept.replaceAll(',', isGrouped ? '' : '.').split('.')
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, MAX_WHOLE_DIGITS)
  if (rest.length === 0 || decimals === 0) return digits
  return `${digits || '0'}.${rest.join('').slice(0, decimals)}`
}

/** In the smallest unit. Saving and importing share this rule, so a backup always fits back in. */
export function isValidAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0
}

/** Shows an amount without the currency code. Decimals appear only when needed. */
export function formatAmount(amount: number, currency: string): string {
  const { decimals, formatter } = formatFor(currency)
  return formatter.format(amount / 10 ** decimals)
}

function formatFor(currency: string): CurrencyFormat {
  const format = formats.get(currency) ?? createFormat(currency)
  formats.set(currency, format)
  return format
}

function createFormat(currency: string): CurrencyFormat {
  const options = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
  const decimals = options.maximumFractionDigits ?? 2
  const formatter = new Intl.NumberFormat('en', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    trailingZeroDisplay: 'stripIfInteger',
  })
  return { decimals, formatter }
}

/** Writes an amount the way someone would type it, so `parseAmount` reads it back exactly. */
export function amountToInput(amount: number, currency: string): string {
  const decimals = decimalsFor(currency)
  const digits = String(amount).padStart(decimals + 1, '0')
  const whole = digits.slice(0, digits.length - decimals)
  const fraction = digits.slice(digits.length - decimals)
  return Number(fraction) === 0 ? whole : `${whole}.${fraction}`
}
