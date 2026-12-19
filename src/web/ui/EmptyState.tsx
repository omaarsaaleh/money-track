import type { ReactNode } from 'react'

type EmptyStateProps = { title: string; body: string; action?: ReactNode }

export function EmptyState({ title, body, action }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-xs flex-col items-center px-4 py-10 text-center">
      <h2 className="text-title font-semibold text-balance">{title}</h2>
      <p className="mt-1 text-body text-pretty text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
