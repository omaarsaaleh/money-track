import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  const viewport = window.visualViewport
  viewport?.addEventListener('resize', onChange)
  viewport?.addEventListener('scroll', onChange)
  return () => {
    viewport?.removeEventListener('resize', onChange)
    viewport?.removeEventListener('scroll', onChange)
  }
}

function getInset(): number {
  const viewport = window.visualViewport
  // While pinch-zoomed the viewport is smaller for another reason.
  if (!viewport || viewport.scale > 1.01) return 0
  return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
}

/**
 * Height in pixels of the bottom of the page covered by the phone keyboard.
 * Phones lay the keyboard over the page, so `bottom: 0` alone would end up behind it.
 */
export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, getInset)
}
