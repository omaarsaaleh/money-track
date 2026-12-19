/** Number of decimals a currency uses: EGP 2, KWD 3, JPY 0. */
export function decimalsFor(currency: string): number {
  const options = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
  return options.maximumFractionDigits ?? 2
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
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}

/** Shows an amount without the currency code. Decimals appear only when needed. */
export function formatAmount(amount: number, currency: string): string {
  const decimals = decimalsFor(currency)
  const isWhole = amount % 10 ** decimals === 0
  return new Intl.NumberFormat('en', {
    minimumFractionDigits: isWhole ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(amount / 10 ** decimals)
}
