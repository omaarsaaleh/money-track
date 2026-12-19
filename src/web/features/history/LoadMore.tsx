import { useEffect, useRef } from 'react'

/** Asks for more rows well before the user reaches the end. */
export function LoadMore({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([change]) => {
        if (change?.isIntersecting) onVisible()
      },
      { rootMargin: '1500px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [onVisible])

  return <div ref={ref} className="h-px" />
}
