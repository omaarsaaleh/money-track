import type { ReactNode } from 'react'
import { cx } from './cx'

type ScreenProps = {
  title: string
  /** A link above the title, for a page that is not a tab. */
  back?: ReactNode
  actions?: ReactNode
  children: ReactNode
}

/** One tab or page: its heading, the safe areas, and room at the bottom for the tab bar. */
export function Screen({ title, back, actions, children }: ScreenProps) {
  return (
    <main
      className={cx(
        'mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+--spacing(24))]',
        back
          ? 'pt-[calc(env(safe-area-inset-top)+--spacing(2))]'
          : 'pt-[calc(env(safe-area-inset-top)+--spacing(4))]',
      )}
    >
      {back ? <div className="mb-1">{back}</div> : null}
      <header className="mb-4 flex min-h-11 items-center justify-between gap-3">
        <h1 className="min-w-0 text-display font-light tracking-tighter wrap-break-word">
          {title}
        </h1>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </main>
  )
}
