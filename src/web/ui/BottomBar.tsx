import type { ReactNode } from 'react'
import { useKeyboardInset } from './useKeyboardInset'

/**
 * Actions that stay at the bottom of a page that scrolls, above the phone keyboard when it is
 * open. Only this bar follows the keyboard, so the page above it does not render again.
 */
export function BottomBar({ children }: { children: ReactNode }) {
  const keyboardInset = useKeyboardInset()
  return (
    <div
      className="sticky -mx-4 flex flex-col gap-2 border-t border-line bg-page px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+--spacing(3))]"
      style={{ bottom: keyboardInset }}
    >
      {children}
    </div>
  )
}
