import { Link, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icons'
import { Avatar } from './ui'

function HexMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 40 44" className={className} aria-hidden="true">
      <path d="M20 2L4 11v10l16-9 16 9V11L20 2z" fill="#2ba6de" />
      <path d="M36 11v22l-8 4.5V15.5L36 11z" fill="#f58220" />
      <path d="M4 11v22l16 9 8-4.5-16-9V15.5L4 11z" fill="#8dc63f" />
      <path d="M28 37.5L20 42l-8-4.5 8-4.5 8 4.5z" fill="#fdb913" />
    </svg>
  )
}

const navItems = [
  { key: 'dashboard', label: 'Home', icon: 'stroke_home', to: '/' },
  { key: 'clients', label: 'Clients', icon: 'users', to: '/clients' },
  { key: 'handbooks', label: 'Handbooks', icon: 'book', to: '/handbooks' },
  // Leave Cases removed from top nav — now surfaced via the per-client rollup
  // on the Clients list and Client detail pages. The /leave route still works.
  { key: 'compliance', label: 'Alerts', icon: 'shield', disabled: true },
  { key: 'templates', label: 'Templates', icon: 'layers', disabled: true },
]

function resolvePage(pathname) {
  if (pathname === '/' ) return { key: 'dashboard', title: 'Dashboard' }
  if (pathname.startsWith('/clients/')) return { key: 'clients', title: 'Client Profile' }
  if (pathname.startsWith('/clients')) return { key: 'clients', title: 'Clients' }
  if (pathname.startsWith('/handbooks/new')) return { key: 'handbooks', title: 'New Handbook' }
  if (pathname.startsWith('/handbooks/preview')) return { key: 'handbooks', title: 'Handbook Draft' }
  if (pathname.startsWith('/handbooks')) return { key: 'handbooks', title: 'Handbooks' }
  if (pathname.startsWith('/leave')) return { key: 'leave', title: 'Leave Cases' }
  return { key: '', title: '' }
}

export default function Layout() {
  const { pathname } = useLocation()
  const { key: activeKey, title } = resolvePage(pathname)

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-1.5 focus:text-sm focus:font-semibold focus:text-navy-800 focus:shadow-lg"
      >
        Skip to content
      </a>
      {/* Top navy bar */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-navy-800 via-navy-700 to-navy-800 shadow-lg shadow-navy-900/20">
        <div className="flex h-14 items-center gap-3 px-4 sm:gap-6 sm:px-6">
          {/* Brand */}
          <Link
            to="/"
            aria-label="OneDigital HR Consulting Hub — home"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-800"
          >
            <HexMark />
            <span className="hidden items-baseline gap-1 lg:flex">
              <span className="text-[15px] font-extrabold tracking-wide text-white">ONE</span>
              <span className="-ml-1 text-[15px] font-light tracking-wide text-white">DIGITAL</span>
            </span>
            <span className="ml-1 hidden border-l border-navy-500 pl-3 text-[10px] font-semibold uppercase tracking-widest text-navy-200 xl:block">
              HR Consulting Hub
            </span>
          </Link>

          {/* Horizontal nav */}
          <nav aria-label="Primary" className="flex h-14 flex-1 items-stretch justify-start gap-0.5 overflow-x-auto sm:justify-center sm:gap-1">
            {navItems.map((item) => {
              const active = item.key === activeKey
              if (item.disabled) {
                return (
                  <div
                    key={item.key}
                    className="hidden cursor-not-allowed flex-col items-center justify-center gap-1 px-4 text-navy-400 lg:flex"
                    title="Coming soon"
                    aria-disabled="true"
                  >
                    <Icon name={item.icon} className="h-[17px] w-[17px]" />
                    <span className="text-[9px] font-semibold uppercase tracking-wider">{item.label}</span>
                    <span className="sr-only">(coming soon)</span>
                  </div>
                )
              }
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex shrink-0 flex-col items-center justify-center gap-1 px-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400 sm:px-4 ${
                    active ? 'bg-navy-800 text-white' : 'text-navy-200 hover:bg-navy-600/60 hover:text-white'
                  }`}
                >
                  <Icon name={item.icon} className="h-[17px] w-[17px]" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider">{item.label}</span>
                  {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-odorange-500" />}
                </Link>
              )
            })}
          </nav>

          {/* Right cluster */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="relative hidden md:block">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-300" />
              <input
                type="search"
                aria-label="Search clients, handbooks, and cases"
                placeholder="Search…"
                className="w-48 rounded-full border border-navy-500 bg-navy-800/60 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-navy-300 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
            <button
              type="button"
              aria-label="Notifications, unread"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-navy-200 hover:bg-navy-600/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <Icon name="bell" className="h-[17px] w-[17px]" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-odorange-500 ring-2 ring-navy-700" />
            </button>
            <Avatar name="Chad Rooks" color="bg-brand-500" size="h-8 w-8 text-xs" />
          </div>
        </div>
        {/* Brand accent line — echoes the hexagon colors */}
        <div className="h-0.5 w-full bg-gradient-to-r from-brand-500 via-odgreen-500 to-odorange-500" />
      </header>

      {/* Sub-header */}
      <div className="border-b border-slate-200/70 bg-white/70 backdrop-blur-sm">
        <div className="flex h-12 items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-navy-700">{title}</h1>
            <span className="hidden text-xs text-slate-400 sm:inline">· HR Consulting</span>
          </div>
          <span className="hidden text-xs text-slate-400 sm:inline">Saturday, July 11, 2026</span>
        </div>
      </div>

      <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
