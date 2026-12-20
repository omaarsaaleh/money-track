import { cx } from './cx'

type Size = 'hero' | 'title' | 'row'
type Tone = 'neutral' | 'income' | 'muted'

type AmountProps = {
  /** Already formatted. Include the "+" for income, since color alone is not enough. */
  text: string
  currency?: string | undefined
  size?: Size | undefined
  tone?: Tone | undefined
  /** Crossed out, for example after a refund. */
  struck?: boolean | undefined
}

const tones: Record<Tone, string> = {
  neutral: 'text-ink',
  income: 'text-income',
  muted: 'text-muted',
}

export const currencySizes: Record<Size, string> = {
  hero: 'text-body font-normal',
  title: 'text-label font-normal',
  row: 'text-caption font-normal',
}

/**
 * Hero amounts up to 999,999.99 share one size, so months look the same. Longer ones step down to
 * fit on a 320px screen.
 */
export function numberSize(size: Size, length: number): string {
  if (size === 'row') return 'text-body font-medium'
  if (size === 'title') return 'text-title font-medium'
  if (length <= 10) return 'text-hero font-light tracking-tighter'
  if (length <= 12) return 'text-display font-light tracking-tighter'
  if (length <= 15) return 'text-screen font-light tracking-tight'
  return 'text-title font-normal'
}

export function Amount({
  text,
  currency,
  size = 'row',
  tone = 'neutral',
  struck = false,
}: AmountProps) {
  const Tag = struck ? 's' : 'span'

  return (
    <span
      className={cx(
        'inline-flex max-w-full flex-wrap items-baseline tabular-nums',
        size === 'hero' ? 'gap-x-2' : 'gap-x-1',
      )}
    >
      <Tag
        className={cx(
          'min-w-0 wrap-anywhere',
          numberSize(size, text.length),
          tones[struck ? 'muted' : tone],
        )}
      >
        {text}
      </Tag>
      {currency ? (
        <>
          {' '}
          <span className={cx('text-muted', currencySizes[size])}>{currency}</span>
        </>
      ) : null}
    </span>
  )
}
