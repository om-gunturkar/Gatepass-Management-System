import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, ClipboardCheck, Footprints, LogOut, ScanLine, Ticket, UserCog, UserRound, Users } from 'lucide-react'
import { useAuth } from '../utils/auth'
import ThemeToggle from './ThemeToggle'

const ACCOUNT = { to: '/account', label: 'Account', icon: UserRound }
const SCAN = { to: '/gate', label: 'Gate', icon: ScanLine }
const WARDEN = [
  { to: '/requests', label: 'Requests', icon: ClipboardCheck },
  { to: '/outside', label: 'Outside', icon: Footprints },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
]

export const LINKS = {
  student: [{ to: '/pass', label: 'My pass', icon: Ticket }, ACCOUNT],
  guard: [SCAN, ACCOUNT],
  warden: [...WARDEN, ACCOUNT],
  admin: [...WARDEN, SCAN, { to: '/staff', label: 'Staff', icon: UserCog }, ACCOUNT],
}

const Layout = () => {
  const { user, logout } = useAuth()
  const links = LINKS[user.role]

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <header className="sticky top-0 z-20 bg-card border-b border-line">
        <div className="max-w-6xl mx-auto h-16 px-4 md:px-6 flex items-center gap-2">
          <img src="/icon.svg" alt="" className="w-8 h-8" />
          <span className="text-lg font-bold tracking-tight mr-4">Gatepass</span>
          <nav aria-label="Main" className="hidden md:flex gap-1">
            {links.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => `px-3 py-2.5 rounded-lg text-sm font-semibold ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'}`}>{label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center">
            <ThemeToggle />
            <button type="button" onClick={logout} aria-label="Log out" className="h-11 min-w-11 px-3 inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold hover:bg-soft">
              <LogOut className="w-5 h-5" /><span className="hidden lg:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
        <Outlet />
      </main>

      <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-card border-t border-line flex overflow-x-auto pb-[env(safe-area-inset-bottom)]">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex-1 min-w-16 py-2.5 flex flex-col items-center gap-1 text-xs font-semibold ${isActive ? 'text-accent' : 'text-muted'}`}>
            <Icon className="w-5 h-5" />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default Layout
