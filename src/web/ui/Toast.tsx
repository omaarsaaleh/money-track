import {
  createContext,
  use,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'

const VISIBLE_MS = 6000

type ToastMessage = {
  message: string
  action?: { label: string; onClick: () => void } | undefined
}
type ShowToast = (toast: ToastMessage) => void

const ToastContext = createContext<ShowToast | null>(null)

/** Returns a function that shows a short message. A new message replaces the current one. */
export function useToast(): ShowToast {
  const show = use(ToastContext)
  if (!show) throw new Error('useToast needs a ToastProvider above it.')
  return show
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const lastId = useRef(0)
  const [toast, setToast] = useState<(ToastMessage & { id: number }) | null>(null)
  const show = useCallback<ShowToast>((next) => {
    lastId.current += 1
    setToast({ ...next, id: lastId.current })
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      {/* Above the tab bar, where only content sits. Taps go through it, except on its button. */}
      {/* Always on the page, because screen readers only announce changes to a known region. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+--spacing(17))] z-50 mx-auto max-w-md"
      >
        {toast ? (
          <ToastCard
            key={toast.id}
            message={toast.message}
            action={toast.action}
            onDone={() => setToast(null)}
          />
        ) : null}
      </div>
    </ToastContext>
  )
}

function ToastCard({ message, action, onDone }: ToastMessage & { onDone: () => void }) {
  // The time stops while the user is on the toast, so Undo does not vanish from under them.
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const paused = hovered || focused
  const finish = useEffectEvent(onDone)

  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => finish(), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [paused])

  return (
    <div
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="flex min-h-13 items-center gap-2 rounded-control bg-ink py-1 pr-1 pl-4 text-label text-page shadow-raised transition duration-200 ease-out starting:translate-y-2 starting:opacity-0"
    >
      <p className="min-w-0 flex-1 py-2 pr-3 wrap-break-word">{message}</p>
      {action ? (
        <button
          type="button"
          onClick={() => {
            onDone()
            action.onClick()
          }}
          className="pointer-events-auto min-h-11 min-w-11 shrink-0 touch-manipulation rounded-control px-3 font-semibold underline underline-offset-4 -outline-offset-4 outline-page transition-opacity duration-150 active:opacity-70"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  )
}
