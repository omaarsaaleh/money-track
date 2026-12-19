import { NavLink } from 'react-router'

const TABS = [
  { to: '/', label: 'Add' },
  { to: '/history', label: 'History' },
  { to: '/overview', label: 'Overview' },
]

export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-3">
        {TABS.map(({ to, label }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex h-14 touch-manipulation items-center justify-center text-label ${
                  isActive ? 'font-semibold text-ink' : 'text-muted active:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
