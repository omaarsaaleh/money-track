import { CircleAlert } from 'lucide-react'

/** For errors that belong to a button. Inputs show theirs through Field. */
export function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="flex gap-1.5 text-label text-danger">
      <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 wrap-break-word">{children}</span>
    </p>
  )
}
