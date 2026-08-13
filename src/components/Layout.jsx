import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Authenticated app shell: top bar with the two views (Ledger, Dashboard),
 * the signed-in user's email, and a sign-out button. Renders the active route
 * via <Outlet>.
 */
export default function Layout() {
  const { user, signOut } = useAuth()

  const tab = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-surface text-text' : 'text-muted hover:text-text'
    }`

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="font-semibold">Trading Record</span>
            <nav className="flex items-center gap-1">
              <NavLink to="/" end className={tab}>Ledger</NavLink>
              <NavLink to="/dashboard" className={tab}>Dashboard</NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={signOut}
              className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-text"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
