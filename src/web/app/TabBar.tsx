import { Plus } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router'

/** Adding and editing fill the screen, so they have no tab bar. */
const WITHOUT_TABS = /^\/(add|history\/.+)$/

const tabStyles = ({ isActive }: { isActive: boolean }) =>
  `flex h-14 touch-manipulation items-center justify-center text-label ${
    isActive ? 'font-semibold text-ink' : 'text-muted active:text-ink'
  }`

export function TabBar() {
  const { pathname } = useLocation()
  if (WITHOUT_TABS.test(pathname)) return null

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-3">
        <li>
          <NavLink to="/" end className={tabStyles}>
            Home
          </NavLink>
        </li>
        <li className="flex items-center justify-center">
          <Link
            to="/add"
            aria-label="Add entry"
            className="flex size-11 touch-manipulation items-center justify-center rounded-control bg-accent text-on-accent outline-offset-2 outline-pulse transition-colors duration-150 hover:bg-accent-pressed focus-visible:outline-2 active:bg-accent-pressed"
          >
            <Plus aria-hidden="true" className="size-6" />
          </Link>
        </li>
        <li>
          <NavLink to="/history" className={tabStyles}>
            History
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
