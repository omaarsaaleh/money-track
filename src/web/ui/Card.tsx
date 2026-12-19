import { useId, type ReactNode } from 'react'

type CardProps = { title?: string | undefined; action?: ReactNode; children: ReactNode }

/** A section of a screen. A line above it sets it apart, not a box around it. */
export function Card({ title, action, children }: CardProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className="min-w-0 border-t border-line pt-4 pb-2"
    >
      {title || action ? (
        <div className="mb-2 flex items-center justify-between gap-3">
          {title ? (
            <h2 id={titleId} className="min-w-0 text-body font-semibold wrap-break-word">
              {title}
            </h2>
          ) : null}
          {action ? (
            <div className="ml-auto shrink-0 has-[button]:-my-3 has-[button]:-mr-3">{action}</div>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}
