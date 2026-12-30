import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Boxes, FileText, Factory, Inbox, LayoutDashboard, LogOut, Menu, Package, Settings, X } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { adminApi } from '../../lib/api.js'
import { usePageMeta } from '../../lib/meta.js'

const LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/dashboard/products', label: 'Products', icon: Package },
  { to: '/admin/dashboard/categories', label: 'Categories', icon: Boxes },
  { to: '/admin/dashboard/industries', label: 'Industries', icon: Factory },
  { to: '/admin/dashboard/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/dashboard/content', label: 'Website Content', icon: FileText },
  { to: '/admin/dashboard/settings', label: 'Settings', icon: Settings },
]

export default function AdminLayout() {
  usePageMeta('Admin dashboard | HORECA ENTERPRISES', 'HORECA ENTERPRISES administration.')
  const navigate = useNavigate()
  const location = useLocation()
  const [session, setSession] = useState({ status: 'checking', email: '' })
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    let active = true
    const toLogin = () => navigate('/admin/login', { replace: true, state: { from: location.pathname } })
    adminApi
      .me()
      .then((data) => active && setSession({ status: 'ok', email: data.email }))
      .catch(() => active && toLogin())
    const onUnauthorised = () => toLogin()
    window.addEventListener('horeca:unauthorised', onUnauthorised)
    return () => {
      active = false
      window.removeEventListener('horeca:unauthorised', onUnauthorised)
    }
    // Only check the session once per visit to the dashboard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => setMenuOpen(false), [location.pathname])

  async function logout() {
    try {
      await adminApi.logout()
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  if (session.status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-light-grey text-[15px] text-[#5A5E66]" role="status">
        Checking your session...
      </div>
    )
  }

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium transition-[background-color,color] duration-200 ${
              isActive ? 'bg-white/10 text-white' : 'text-[#C9CBD1] hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={logout}
        className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[14.5px] font-medium text-[#C9CBD1] transition-colors duration-200 hover:bg-white/5 hover:text-white"
      >
        <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
        Logout
      </button>
    </nav>
  )

  return (
    <div className="min-h-screen bg-light-grey lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-charcoal p-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="px-2 pt-2 pb-8">
          <Logo className="[&_span:first-child]:text-white [&_span:last-child]:text-[#FF7A70]" />
          <p className="mt-4 text-[12px] font-semibold tracking-[0.14em] text-[#9A9EA6] uppercase">Super admin</p>
        </div>
        {nav}
        <p className="mt-auto truncate px-2 text-[12.5px] text-[#9A9EA6]" title={session.email}>Signed in as {session.email}</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/5 bg-white px-5 py-3 lg:hidden">
          <Logo />
          <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-controls="admin-mobile-nav" aria-label={menuOpen ? 'Close menu' : 'Open menu'} className="inline-flex size-10 items-center justify-center rounded-md hover:bg-light-grey">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </header>
        {menuOpen && (
          <div id="admin-mobile-nav" className="border-b border-black/5 bg-charcoal p-4 lg:hidden">
            {nav}
          </div>
        )}
        <main className="w-full min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <Outlet context={{ email: session.email }} />
        </main>
      </div>
    </div>
  )
}
