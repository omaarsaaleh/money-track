import { useEffect, useEffectEvent, useRef } from 'react'
import { Delete } from 'lucide-react'

type NumberPadProps = {
  /** The typed text, such as "" or "12.5". */
  value: string
  onChange: (value: string) => void
  /** How many decimals the currency has. With 0 there is no decimal point. */
  decimals: number
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const MAX_WHOLE_DIGITS = 12

/** Returns the value after a key press, or the same value when the key is refused. */
function press(value: string, key: string, decimals: number): string {
  if (key === 'Backspace') return value.slice(0, -1)

  const [whole = '', fraction] = value.split('.')
  if (key === '.') {
    if (decimals === 0 || fraction !== undefined) return value
    return `${whole || '0'}.`
  }
  if (fraction !== undefined) return fraction.length < decimals ? value + key : value
  if (whole === '0') return key
  return whole.length < MAX_WHOLE_DIGITS ? value + key : value
}

/** Turns a hardware key into a pad key. */
function padKey(event: KeyboardEvent): string | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return undefined
  if (/^[0-9.]$/.test(event.key) || event.key === 'Backspace') return event.key
  return event.key === ',' ? '.' : undefined
}

/** True when the key press belongs to something else on the page. */
function isBusyElsewhere({ target }: KeyboardEvent, pad: HTMLElement): boolean {
  if (target instanceof Node && pad.contains(target)) return false

  const inOtherControl =
    target instanceof Element &&
    target.closest('input, textarea, select, button, a, [contenteditable]') !== null
  const openDialogs = [...document.querySelectorAll('dialog[open]')]
  return inOtherControl || openDialogs.some((dialog) => !dialog.contains(pad))
}

const keyStyles =
  'flex min-h-14 touch-manipulation items-center justify-center rounded-control text-screen font-light transition-colors duration-150 select-none hover:bg-sunken active:bg-line active:duration-0'

/** Fills the height of a flex column. */
export function NumberPad({ value, onChange, decimals }: NumberPadProps) {
  const padRef = useRef<HTMLDivElement>(null)

  function type(key: string) {
    const next = press(value, key, decimals)
    if (next !== value) onChange(next)
  }

  const onHardwareKey = useEffectEvent((event: KeyboardEvent) => {
    const key = padKey(event)
    if (!key || event.defaultPrevented) return
    if (!padRef.current || isBusyElsewhere(event, padRef.current)) return
    event.preventDefault()
    type(key)
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onHardwareKey(event)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  return (
    <div
      ref={padRef}
      role="group"
      aria-label="Number pad"
      className="grid flex-1 auto-rows-fr grid-cols-3 gap-1"
    >
      {DIGITS.map((digit) => (
        <button key={digit} type="button" className={keyStyles} onClick={() => type(digit)}>
          {digit}
        </button>
      ))}
      {decimals > 0 ? (
        <button
          type="button"
          aria-label="Decimal point"
          className={keyStyles}
          onClick={() => type('.')}
        >
          .
        </button>
      ) : (
        <span />
      )}
      <button type="button" className={keyStyles} onClick={() => type('0')}>
        0
      </button>
      <button
        type="button"
        aria-label="Delete last digit"
        className={keyStyles}
        onClick={() => type('Backspace')}
      >
        <Delete aria-hidden="true" className="size-7" />
      </button>
    </div>
  )
}
