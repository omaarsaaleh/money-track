import { useSyncExternalStore } from 'react'

/** The date on this device, YYYY-MM-DD. */
export function toLocalDate(time: Date): string {
  const month = String(time.getMonth() + 1).padStart(2, '0')
  const day = String(time.getDate()).padStart(2, '0')
  return `${time.getFullYear()}-${month}-${day}`
}

export function localToday(): string {
  return toLocalDate(new Date())
}

/** Stays correct when the app is left open past midnight. */
export function useToday(): string {
  return useSyncExternalStore(watchForNewDay, localToday)
}

function watchForNewDay(onChange: () => void): () => void {
  const timer = setInterval(onChange, 60_000)
  document.addEventListener('visibilitychange', onChange)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
  }
}
