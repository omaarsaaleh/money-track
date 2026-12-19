import { useId } from 'react'

type SegmentedControlProps<T extends string> = {
  /** Read by screen readers, not shown. */
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** Words in a row, the chosen one in bold. Built on radio buttons, so the arrow keys work as expected. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()

  return (
    <div role="radiogroup" aria-label={label} className="flex gap-6">
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex h-11 min-w-0 cursor-pointer touch-manipulation items-center rounded-control text-body text-muted outline-pulse transition-colors duration-150 select-none active:text-ink has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          <span className="truncate">{option.label}</span>
        </label>
      ))}
    </div>
  )
}
