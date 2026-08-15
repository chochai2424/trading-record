import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo, IconDashboard, IconLedger, IconUpload, IconLogout, IconMenu } from './icons'

/**
 * Authenticated app shell — Dime skin. 264px sidebar (logo lockup, grouped nav,
 * user chip pinned bottom) + top bar (page title/sub, currency lens, primary
 * "Upload slip"). Below 820px the sidebar collapses behind a hamburger.
 *
 * State shared with pages via <Outlet context>:
 *   currency / setCurrency — dashboard currency lens (USD/THB)
 *   uploadNonce            — bumped by the top-bar/sidebar CTA; Ledger opens its modal
 */
const TITLES = {
  '/': { title: 'Ledger', sub: 'Every execution, newest first' },
  '/dashboard': { title: 'Dashboard', sub: 'Realized P/L by month' },
}

function NavItem({ to, icon: Icon, label, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-gradient-to-r from-dime to-dime-deep text-bg shadow-glow'
            : 'text-muted hover:bg-white/5 hover:text-text'
        }`
      }
    >
      <Icon width={18} height={18} />
      {label}
    </NavLink>
  )
}

export default function Layout() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [currency, setCurrency] = useState('USD')
  const [uploadNonce, setUploadNonce] = useState(0)
  const [open, setOpen] = useState(false)

  const meta = TITLES[pathname] ?? { title: 'Trading Record', sub: '' }
  const closeMobile = () => setOpen(false)

  function requestUpload() {
    if (pathname !== '/') navigate('/')
    setUploadNonce((n) => n + 1)
    closeMobile()
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-border bg-bg2/80 px-4 py-5 backdrop-blur-xl transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-8 flex items-center gap-3 px-1">
          <Logo size={36} />
          <div className="leading-tight">
            <div className="font-extrabold tracking-tight">Dime</div>
            <div className="text-xs text-muted">Trading Record</div>
          </div>
        </div>

        <nav className="space-y-6">
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Overview</p>
            <div className="space-y-1">
              <NavItem to="/" icon={IconLedger} label="Ledger" onNavigate={closeMobile} />
              <NavItem to="/dashboard" icon={IconDashboard} label="Dashboard" onNavigate={closeMobile} />
            </div>
          </div>
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Actions</p>
            <button
              type="button"
              onClick={requestUpload}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-text"
            >
              <IconUpload width={18} height={18} />
              Upload slip
            </button>
          </div>
        </nav>

        <div className="mt-auto pt-6">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-white/[0.03] px-3 py-2">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-dime-soft text-sm font-bold text-dime">
              {(user?.email?.[0] ?? '?').toUpperCase()}
            </div>
            <span className="min-w-0 flex-1 truncate text-xs text-muted">{user?.email}</span>
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              className="cursor-pointer rounded-lg p-1.5 text-muted transition-colors hover:bg-white/5 hover:text-loss"
            >
              <IconLogout width={16} height={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Scrim for the mobile drawer */}
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={closeMobile} />}

      {/* Main column */}
      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-border bg-bg/70 backdrop-blur-xl">
          <div className="flex items-center gap-4 px-5 py-4 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="cursor-pointer rounded-lg border border-border p-2 text-muted lg:hidden"
              aria-label="Open menu"
            >
              <IconMenu width={18} height={18} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold">{meta.title}</h1>
              {meta.sub && <p className="truncate text-xs text-muted">{meta.sub}</p>}
            </div>

            {pathname === '/dashboard' && (
              <div className="flex items-center rounded-xl border border-border bg-bg2 p-0.5">
                {['USD', 'THB'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      currency === c ? 'bg-dime text-bg' : 'text-muted hover:text-text'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            <button type="button" onClick={requestUpload} className="btn-primary hidden cursor-pointer items-center gap-2 sm:flex">
              <IconUpload width={16} height={16} />
              Upload slip
            </button>
          </div>
        </header>

        <main className="px-5 py-6 lg:px-8 lg:py-8">
          <Outlet context={{ currency, setCurrency, uploadNonce }} />
        </main>
      </div>
    </div>
  )
}
