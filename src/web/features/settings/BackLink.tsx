import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'

export function BackLink() {
  return (
    <Link
      to="/overview"
      replace
      className="-ml-2 inline-flex min-h-11 touch-manipulation items-center gap-1 rounded-control pr-3 pl-1 text-label font-medium hover:bg-sunken active:bg-line"
    >
      <ChevronLeft aria-hidden="true" className="size-5" />
      Back to Overview
    </Link>
  )
}
