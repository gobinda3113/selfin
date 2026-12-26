import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { usePageTitle } from '../hooks/ui'
import { Alert } from '../components/ui/Alert'
import logo from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'
import loginMascot from '../assets/login-mascot.png'

export default function Login() {
  const { login, register } = useAuth()
  const { theme } = usePreferences()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [mode, setMode] = useState(() => (searchParams.get('mode') === 'register' ? 'register' : 'login'))
  usePageTitle(mode === 'login' ? 'Sign In' : 'Create Account')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const isLogin = mode === 'login'

  function validate() {
    const errs = {}
    if (!isLogin && form.name.trim().length < 2) errs.name = 'Please enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address.'
    if (form.password.length < 6) errs.password = 'Password needs at least 6 characters.'
    return errs
  }

  async function onSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setError(Object.values(errs)[0])
      return
    }
    setError('')
    setBusy(true)
    try {
      const res = isLogin
        ? await login(form.email, form.password)
        : await register(form.name.trim(), form.email, form.password)
      if (res?.success) {
        navigate('/dashboard', { replace: true })
      } else {
        setError(res?.message || 'Something went wrong. Please try again.')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-full grid grid-cols-1 lg:grid-cols-2 bg-surface dark:bg-slate-950 lg:overflow-hidden">
      {/* Left Showcase Panel with SelfFin Mascot */}
      <aside className="hidden lg:flex relative flex-col p-10 xl:p-12 bg-gradient-to-br from-[#022c22] via-[#064e3b] to-[#0b1120] text-white overflow-hidden select-none">
        {/* Ambient Emerald Glow Accents */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#10b981]/20 blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#4edea3]/15 blur-[130px] pointer-events-none" />

        {/* Top-Left Back to Home */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            aria-label="Back to Home"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold backdrop-blur-sm transition-colors focus:outline-none"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Center Mascot Showcase */}
        <div className="relative z-10 flex-1 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-6 rounded-full bg-[#34d399]/20 blur-3xl pointer-events-none" />
            <img
              src={loginMascot}
              alt="SelfFin Money Mascot"
              className="relative w-full max-w-[380px] xl:max-w-[440px] h-auto object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
            />
          </div>
        </div>
      </aside>

      {/* Right Clean Auth Form Column */}
      <main id="main-content" className="flex flex-col items-center justify-center px-6 py-6 sm:px-10 bg-surface dark:bg-slate-950 overflow-y-auto lg:overflow-hidden relative">
        <Link
          to="/"
          aria-label="Back to Home"
          className="lg:hidden self-start mb-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-outline-variant/40 bg-surface-container-lowest/80 text-xs font-semibold text-on-surface hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">arrow_back</span>
          <span>Back to Home</span>
        </Link>
        <div className="w-full max-w-[390px] flex flex-col gap-3.5 relative">
          {/* Mobile-only Brand Logo */}
          <div className="lg:hidden flex justify-center mb-1">
            <Link to="/" aria-label="SelfFin Home">
              <img
                alt="SelfFin Logo"
                className="h-12 w-auto object-contain"
                src={theme === 'dark' ? logoDark : logo}
              />
            </Link>
          </div>

          <div className="flex flex-col items-center lg:items-start gap-1">
            <h1 className="text-2xl sm:text-[28px] leading-tight font-bold text-on-surface tracking-tight text-center lg:text-left">
              {isLogin ? 'Sign in to SelfFin' : 'Create your account'}
            </h1>
            <p className="text-[13px] sm:text-body-sm text-on-surface-variant text-center lg:text-left">
              {isLogin
                ? 'Manage budgets, cash flow, and reports in NPR.'
                : 'Effortless Financial Management for a Smarter Future.'}
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2.5 w-full">
            {!isLogin && (
              <div className="flex flex-col gap-1">
                <label className="text-[11px] leading-[14px] font-semibold text-on-surface uppercase tracking-wider ml-0.5" htmlFor="name">Full Name</label>
                <div className="relative flex items-center group">
                  <span className="material-symbols-outlined text-[18px] absolute left-3 text-on-surface-variant/50 group-focus-within:text-primary transition-colors">person</span>
                  <input
                    id="name"
                    className="w-full bg-surface-container-lowest dark:bg-slate-900 text-on-surface text-sm py-2.5 pl-10 pr-3 rounded-xl outline-none ring-1 ring-outline-variant/50 focus:ring-2 focus:ring-primary transition-all placeholder:text-on-surface-variant/40"
                    autoComplete="name"
                    placeholder="e.g. Gobinda Adhikari"
                    value={form.name}
                    onChange={set('name')}
                    aria-invalid={!!error && !isLogin}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-[11px] leading-[14px] font-semibold text-on-surface uppercase tracking-wider ml-0.5" htmlFor="email">Email Address</label>
              <div className="relative flex items-center group">
                <span className="material-symbols-outlined text-[18px] absolute left-3 text-on-surface-variant/50 group-focus-within:text-primary transition-colors">mail</span>
                <input
                  id="email"
                  type="email"
                  className="w-full bg-surface-container-lowest dark:bg-slate-900 text-on-surface text-sm py-2.5 pl-10 pr-3 rounded-xl outline-none ring-1 ring-outline-variant/50 focus:ring-2 focus:ring-primary transition-all placeholder:text-on-surface-variant/40"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={set('email')}
                  aria-invalid={!!error}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] leading-[14px] font-semibold text-on-surface uppercase tracking-wider ml-0.5" htmlFor="password">Password</label>
              <div className="relative flex items-center group">
                <span className="material-symbols-outlined text-[18px] absolute left-3 text-on-surface-variant/50 group-focus-within:text-primary transition-colors">lock</span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="w-full bg-surface-container-lowest dark:bg-slate-900 text-on-surface text-sm py-2.5 pl-10 pr-10 rounded-xl outline-none ring-1 ring-outline-variant/50 focus:ring-2 focus:ring-primary transition-all placeholder:text-on-surface-variant/40"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={set('password')}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'form-error' : undefined}
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  className="absolute right-3 text-on-surface-variant hover:text-primary transition-colors focus:outline-none cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="material-symbols-outlined text-[18px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div id="form-error">
                <Alert tone="danger">{error}</Alert>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-semibold text-sm py-2.5 rounded-xl mt-1 shadow-sm hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 group disabled:opacity-50 cursor-pointer"
              disabled={busy}
            >
              {busy ? 'Please wait…' : isLogin ? 'Sign In' : 'Create Account'}
              {!busy && <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>}
            </button>
          </form>

          <div className="flex flex-col items-center gap-2 pt-1 text-center">
            <p className="text-xs sm:text-sm text-on-surface-variant">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                className="font-semibold text-primary hover:opacity-80 hover:underline transition-colors cursor-pointer"
                onClick={() => {
                  setMode(isLogin ? 'register' : 'login')
                  setError('')
                  setForm({ name: '', email: '', password: '' })
                }}
              >
                {isLogin ? 'Register now' : 'Login'}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
