import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'

/**
 * Starts every screen at the top. It comes before the screens in App, so a screen that
 * restores its own scroll position still wins.
 */
export function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
