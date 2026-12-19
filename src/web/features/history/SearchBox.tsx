import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { IconButton, TextInput } from '../../ui'

/** Filtering waits for a short pause, so typing never waits for the list. */
const PAUSE_MS = 150

type SearchBoxProps = { value: string; onChange: (value: string) => void }

export function SearchBox({ value, onChange }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value)
  const [sent, setSent] = useState(value)
  const [received, setReceived] = useState(value)

  // Follow changes made elsewhere, such as "Clear", but not our own value coming back late.
  if (value !== received) {
    setReceived(value)
    if (value !== sent) {
      setSent(value)
      setText(value)
    }
  }

  const term = text.trim()
  const send = useEffectEvent(() => {
    setSent(term)
    onChange(term)
  })
  useEffect(() => {
    if (term === sent) return
    const timer = setTimeout(() => send(), PAUSE_MS)
    return () => clearTimeout(timer)
  }, [term, sent])

  return (
    <div className="relative min-w-0 flex-1">
      <Search
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-5 text-muted"
      />
      <TextInput
        ref={inputRef}
        type="search"
        aria-label="Search merchant, via and notes"
        placeholder="Search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Puts the phone keyboard away, so the results are visible.
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        className="pr-11 pl-11 [&::-webkit-search-cancel-button]:hidden"
      />
      {text ? (
        <IconButton
          label="Clear search"
          className="absolute inset-y-0 right-0.5 my-auto"
          onClick={() => {
            setText('')
            inputRef.current?.focus()
          }}
        >
          <X aria-hidden className="size-5 text-muted" />
        </IconButton>
      ) : null}
    </div>
  )
}
