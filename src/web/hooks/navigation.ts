import { useLocation, useNavigate } from 'react-router'

/**
 * Goes back to the page before. A page opened straight from a link or the home screen has
 * nothing in the app before it, so it goes to `fallback` instead.
 */
export function useLeave(fallback: string): () => void {
  const navigate = useNavigate()
  const isFirstPage = useLocation().key === 'default'
  return () => {
    if (isFirstPage) void navigate(fallback, { replace: true })
    else void navigate(-1)
  }
}
