import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

export function BackupNotice() {
  return (
    <Link
      to="/settings"
      className="-my-2 flex min-h-11 items-center justify-center gap-1 rounded-control text-label text-muted"
    >
      Time to export a backup
      <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  )
}
