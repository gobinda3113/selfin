import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import OnboardingModal from './OnboardingModal'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', end: true },
  { to: '/dashboard/transactions', label: 'Transactions' },
  { to: '/dashboard/budgets', label: 'Budgets' },
  { to: '/dashboard/financial-guidance', label: 'Guidance' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme, dateMode, toggleDateMode } = usePreferences()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [onboardingDismissed, setOnboardingDismissed] = useState(false)
  const menuRef = useRef(null)
  const avatarUrl = user?.avatar || user?.google_avatar
  const initial = (user?.name || '?').charAt(0).toUpperCase()
  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : ''

  const showOnboarding = Boolean(
    user &&
    (user.onboarding_completed === 0 || user.onboarding_completed === false || user.onboarding_completed === '0') &&
    !onboardingDismissed
  )

  useEffect(() => {
    function onDocClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => { setNavOpen(false) }, [location.pathname])

  const doLogout = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex flex-col min-h-screen">
      <style>{`@keyframes slideFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}} .page-enter{animation:slideFadeIn 0.32s cubic-bezier(0.16,1,0.3,1)}`}</style>
      <header className="fixed top-0 w-full z-50 bg-surface-container-lowest/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 max-w-container-max mx-auto px-4 lg:px-lg flex items-center justify-between gap-4">
          <Link to="/dashboard" className="flex items-center shrink-0">
            <img alt="Self Fin Logo" className="h-10 sm:h-12 md:h-14 w-auto object-contain" src={theme === 'dark' ? logoDark : logo} />
          </Link>
          <nav className="hidden md:flex items-center justify-center gap-lg lg:gap-xl h-full min-w-0">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `h-full flex items-center whitespace-nowrap font-medium transition-all duration-300 ease-out border-b-2 ${
                    isActive
                      ? 'text-primary border-primary'
                      : 'text-body-sm text-on-surface-variant hover:text-primary border-transparent hover:border-primary/30'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-sm md:gap-md shrink-0">
            {/* Nepali Date BS / AD Toggle */}
            <button
              type="button"
              onClick={toggleDateMode}
              className="px-2.5 py-1 rounded-lg text-xs font-bold border border-outline-variant/40 hover:bg-surface-container-high transition-all flex items-center gap-1.5 text-on-surface cursor-pointer shadow-xs"
              title={`Switch calendar (Current: ${dateMode === 'BS' ? 'Bikram Sambat (BS)' : 'Gregorian (AD)'})`}
              aria-label={`Switch calendar mode, current is ${dateMode}`}
            >
              <span className="material-symbols-outlined text-[15px] text-primary">calendar_month</span>
              <span className="text-primary font-bold">{dateMode}</span>
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-on-surface hover:bg-surface-container-high transition-colors flex items-center justify-center"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle theme"
            >
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant hover:text-primary">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            <button className="md:hidden p-2 rounded-lg hover:bg-surface-container-high" onClick={()=>setNavOpen(!navOpen)} aria-label="Menu">
              <span className="material-symbols-outlined">{navOpen ? 'close' : 'menu'}</span>
            </button>
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="flex items-center gap-2 py-1 px-1.5 md:pr-2.5 rounded-full hover:bg-surface-container-high transition-all cursor-pointer border border-transparent hover:border-outline-variant/30 outline-none focus:ring-2 focus:ring-primary/40 group"
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title={user?.name || 'Account'}
              >
                <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center overflow-hidden flex-shrink-0 border border-primary/20 shadow-sm relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                    />
                  ) : null}
                  <span className={`text-on-surface text-body-sm font-bold bg-primary text-on-primary w-full h-full flex items-center justify-center ${avatarUrl ? '-z-10 absolute inset-0' : ''}`}>
                    {initial}
                  </span>
                </div>
                {firstName && (
                  <span className="hidden sm:inline-block font-semibold text-body-sm text-on-surface max-w-[120px] truncate group-hover:text-primary transition-colors">
                    {firstName}
                  </span>
                )}
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary transition-colors hidden sm:inline-block">
                  {menuOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>
              {menuOpen && (
                <div role="menu" className="absolute right-0 top-12 w-64 rounded-xl border border-outline/30 bg-surface-container-lowest p-3 shadow-lg text-on-surface">
                  <div className="flex items-center gap-md px-1 pb-2">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-container-high flex items-center justify-center shrink-0 relative">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt=""
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      ) : null}
                      <span className={`font-bold text-primary ${avatarUrl ? '-z-10 absolute inset-0 flex items-center justify-center' : ''}`}>{initial}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-on-surface">{user?.name}</p>
                      <p className="truncate text-body-sm text-on-surface-variant">{user?.email}</p>
                    </div>
                  </div>
                  <Link to="/dashboard/profile" onClick={()=>setMenuOpen(false)} className="flex items-center gap-2 w-full px-2 py-2 rounded-lg hover:bg-surface-container-high text-body-sm text-on-surface">
                    <span className="material-symbols-outlined text-[18px]">person</span> View Profile
                  </Link>
                  <button type="button" role="menuitem" className="btn-outline w-full !justify-center mt-2" onClick={doLogout}>
                    <span aria-hidden="true" className="material-symbols-outlined text-[18px]">logout</span>
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        {navOpen && (
          <div className="md:hidden bg-surface border-t border-outline-variant/20 shadow-lg absolute top-16 left-0 w-full z-40">
            <nav className="flex flex-col px-lg py-md gap-1">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  onClick={()=>setNavOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-3 rounded-xl text-body-md font-medium transition-colors ${isActive ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant hover:bg-surface-container-high'}`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="w-full pt-16 flex-1 flex flex-col">
        <div key={location.pathname} className="page-enter flex-1 flex flex-col">
          <Outlet />
        </div>
      </main>

      <footer className="w-full bg-surface-container-low mt-auto py-xl border-t border-outline-variant/30">
        <div className="max-w-container-max mx-auto px-lg flex flex-col md:flex-row justify-between items-center gap-md text-label-md text-on-surface-variant">
          <div className="flex items-center gap-xs font-headline-sm text-on-surface">Self Fin</div>
          <p>© {new Date().getFullYear()} Self Fin. All rights reserved.</p>
        </div>
      </footer>

      {showOnboarding && (
        <OnboardingModal
          isOpen={showOnboarding}
          onClose={() => setOnboardingDismissed(true)}
        />
      )}
    </div>
  )
}
