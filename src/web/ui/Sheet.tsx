import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { X } from 'lucide-react'
import { cx } from './cx'
import { IconButton } from './IconButton'
import { useKeyboardInset } from './useKeyboardInset'

/** Longer than the closing animation, and than a double tap. */
const CLOSE_MS = 400

type SheetProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Stays visible while the content scrolls. */
  footer?: ReactNode
}

/** The page behind must not scroll while any sheet is open. */
function updatePageScroll() {
  const anyOpen = document.querySelector('dialog[open]') !== null
  document.documentElement.style.overflow = anyOpen ? 'hidden' : ''
}

function closeDialog(dialog: HTMLDialogElement) {
  if (dialog.open) dialog.close()
  updatePageScroll()
}

/**
 * A bottom sheet. Its content is mounted when it opens and removed after it closes, so forms
 * start fresh each time. Focus starts on the title; put `data-autofocus` on an input to start there.
 */
export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()
  const keyboardInset = useKeyboardInset()

  // The content stays for the closing animation. A new key on each opening resets its state.
  const [content, setContent] = useState({ open, mounted: open, key: 0 })
  if (content.open !== open) {
    setContent({ open, mounted: true, key: open ? content.key + 1 : content.key })
  }

  useEffect(() => {
    if (open) return
    const timer = setTimeout(
      () => setContent((current) => ({ ...current, mounted: false })),
      CLOSE_MS,
    )
    return () => clearTimeout(timer)
  }, [open])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!open) {
      closeDialog(dialog)
      return
    }
    dialog.showModal()
    updatePageScroll()
    const first = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? titleRef.current
    first?.focus({ preventScroll: true })
  }, [open])

  // Closing on unmount returns focus even when the parent removes the whole sheet.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    return () => {
      if (dialog) closeDialog(dialog)
    }
  }, [])

  // The keyboard shrinks the sheet, which can push the focused input out of view.
  useEffect(() => {
    const focused = document.activeElement
    if (keyboardInset > 0 && dialogRef.current?.contains(focused)) {
      focused?.scrollIntoView({ block: 'nearest' })
    }
  }, [keyboardInset])

  return (
    <>
      {/* The second tap of a double tap would land on whatever the sheet was covering. */}
      {!open && content.mounted ? <div className="fixed inset-0 z-20" /> : null}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        inert={!open}
        style={{
          bottom: keyboardInset,
          maxHeight: `calc(100dvh - ${keyboardInset}px - env(safe-area-inset-top) - 2rem)`,
        }}
        className={cx(
          'fixed inset-x-0 top-auto mx-auto w-full max-w-xl flex-col overflow-hidden rounded-t-sheet border-t border-line bg-surface text-ink open:flex',
          'translate-y-full transition-[translate,overlay,display] transition-discrete duration-250 ease-out open:translate-y-0 starting:open:translate-y-full',
          'backdrop:bg-overlay backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-250 open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
        )}
        onCancel={(event) => {
          // File inputs inside the sheet send this event too.
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          onClose()
        }}
        onClose={(event) => {
          // The browser may close it without asking first, for example on a second Escape.
          if (event.target === event.currentTarget && open && !event.currentTarget.open) onClose()
        }}
        onPointerDown={(event) => {
          pressedBackdrop.current = event.target === event.currentTarget
        }}
        onClick={(event) => {
          // The content covers the dialog, so a click on the dialog itself is on the backdrop.
          if (event.target === event.currentTarget && pressedBackdrop.current) onClose()
        }}
      >
        {content.mounted ? (
          <SheetContent
            key={content.key}
            open={open}
            onClose={onClose}
            title={title}
            titleId={titleId}
            titleRef={titleRef}
            footer={footer}
          >
            {children}
          </SheetContent>
        ) : null}
      </dialog>
    </>
  )
}

type SheetContentProps = SheetProps & {
  titleId: string
  titleRef: RefObject<HTMLHeadingElement | null>
}

/** Keeps showing the last content while closing, even if the parent has already cleared it. */
const SheetContent = memo(
  function SheetContent({
    onClose,
    title,
    titleId,
    titleRef,
    children,
    footer,
  }: SheetContentProps) {
    return (
      <>
        <header className="flex shrink-0 items-center justify-between gap-3 pt-3 pr-2 pb-1 pl-4">
          <h2
            ref={titleRef}
            id={titleId}
            tabIndex={-1}
            className="min-w-0 text-title font-semibold wrap-break-word outline-none"
          >
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X aria-hidden="true" className="size-6" />
          </IconButton>
        </header>
        <div
          className={cx(
            // Not `flex-1`: Safari on iPhone then ignores the content and shrinks this to nothing.
            'min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 pt-2',
            footer ? 'pb-4' : 'pb-[calc(env(safe-area-inset-bottom)+--spacing(4))]',
          )}
        >
          {children}
        </div>
        {footer ? (
          <footer className="shrink-0 border-t border-line px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+--spacing(3))]">
            {footer}
          </footer>
        ) : null}
      </>
    )
  },
  (_previous, next) => !next.open,
)
