import { Amount } from '../../ui'
import { showTyped } from './form'

type MoneyButtonProps = {
  label: string
  /** Typed text. */
  text: string
  /** Shown in place of the label when the value needs another look. */
  hint?: string | undefined
  /** The number pad types into this one. */
  isActive: boolean
  onClick: () => void
}

export function MoneyButton({ label, text, hint, isActive, onClick }: MoneyButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={`min-w-0 touch-manipulation rounded-control border px-3 py-0.5 text-left transition-colors duration-150 ${
        isActive ? 'border-ink' : 'border-line active:bg-sunken'
      }`}
    >
      <span
        aria-live="polite"
        className={`block truncate text-caption ${hint ? 'font-semibold text-ink' : isActive ? 'text-ink' : 'text-muted'}`}
      >
        {hint ?? label}
      </span>
      <span aria-live="polite" className="block">
        <Amount size="title" text={showTyped(text)} tone={text === '' ? 'muted' : 'neutral'} />
      </span>
    </button>
  )
}
