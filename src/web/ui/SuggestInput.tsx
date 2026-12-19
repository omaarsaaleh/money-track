import { useRef, type MouseEvent } from 'react'
import { Chip } from './Chip'
import { Field } from './Field'
import { TextInput } from './TextInput'

const MAX_SUGGESTIONS = 5

type SuggestInputProps = {
  label: string
  value: string
  /** Called for typing and for picking. */
  onChange: (value: string) => void
  suggestions: string[]
  placeholder?: string | undefined
}

/** Names that start with the typed text come first. A name already typed in full is left out. */
function matching(suggestions: string[], value: string): string[] {
  const typed = value.trim().toLowerCase()
  const matches = suggestions.filter((name) => {
    const lower = name.toLowerCase()
    return lower.includes(typed) && lower !== typed
  })
  const startsWithTyped = (name: string) => name.toLowerCase().startsWith(typed)
  return [
    ...matches.filter(startsWithTyped),
    ...matches.filter((name) => !startsWithTyped(name)),
  ].slice(0, MAX_SUGGESTIONS)
}

export function SuggestInput({
  label,
  value,
  onChange,
  suggestions,
  placeholder,
}: SuggestInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const matches = matching(suggestions, value)

  function pick(name: string, event: MouseEvent<HTMLButtonElement>) {
    // Picked from the keyboard: the chip is about to disappear, so keep the user's place.
    if (document.activeElement === event.currentTarget) inputRef.current?.focus()
    onChange(name)
  }

  return (
    <div className="min-w-0">
      <Field label={label}>
        {(props) => (
          <TextInput
            {...props}
            ref={inputRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
        )}
      </Field>
      {matches.length > 0 ? (
        // Keeping focus in the input stops the phone keyboard from closing under the tap.
        <div
          role="group"
          aria-label={`${label} suggestions`}
          onMouseDown={(event) => event.preventDefault()}
          className="-mx-1 flex scrollbar-none gap-2 overflow-x-auto overscroll-x-contain px-1 pt-2 pb-1"
        >
          {matches.map((name) => (
            <Chip key={name} onClick={(event) => pick(name, event)}>
              {name}
            </Chip>
          ))}
        </div>
      ) : null}
    </div>
  )
}
