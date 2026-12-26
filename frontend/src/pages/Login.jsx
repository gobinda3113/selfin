import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { usePageTitle } from '../hooks/ui'
import { Alert } from '../components/ui/Alert'
import Modal from '../components/ui/Modal'
import { api } from '../lib/api'
import logo from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'
import loginMascot from '../assets/login-mascot.png'

export default function Login() {
  const { login, register, googleLogin } = useAuth()
  const { theme } = usePreferences()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [mode, setMode] = useState(() => (searchParams.get('mode') === 'register' ? 'register' : 'login'))
  usePageTitle(mode === 'login' ? 'Sign In' : 'Create Account')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Real Google OAuth 2.0 state
  const [googleClientId, setGoogleClientId] = useState(() => {
    return (
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      localStorage.getItem('selffin_google_client_id') ||
      ''
    )
  })
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const [configModalOpen, setConfigModalOpen] = useState(false)
  const [configInput, setConfigInput] = useState('')
  const [configSaving, setConfigSaving] = useState(false)
  const [copiedOrigin, setCopiedOrigin] = useState(false)
  const [gisReady, setGisReady] = useState(false)
  const officialBtnRef = useRef(null)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const isLogin = mode === 'login'

  // Fetch configured Google Client ID from backend if not yet stored locally
  useEffect(() => {
    if (!googleClientId) {
      api
        .get('/auth.php?action=google_client_id')
        .then((res) => {
          if (res.data?.client_id) {
            setGoogleClientId(res.data.client_id)
            localStorage.setItem('selffin_google_client_id', res.data.client_id)
          }
        })
        .catch(() => {})
    }
  }, [googleClientId])

  // Check and wait for Google Identity Services script
  useEffect(() => {
    const checkGis = () => {
      if (typeof window !== 'undefined' && window.google?.accounts) {
        setGisReady(true)
        return true
      }
      return false
    }

    if (!checkGis()) {
      const interval = setInterval(() => {
        if (checkGis()) clearInterval(interval)
      }, 300)
      return () => clearInterval(interval)
    }
  }, [])

  // Initialize GIS and render official Google button when Client ID is ready
  useEffect(() => {
    if (!gisReady || !googleClientId) return

    try {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (response?.credential) {
              await handleGoogleAuthSuccess({ credential: response.credential })
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        })

        if (officialBtnRef.current) {
          officialBtnRef.current.innerHTML = ''
          window.google.accounts.id.renderButton(officialBtnRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: isLogin ? 'signin_with' : 'signup_with',
            shape: 'rectangular',
            width: 384,
            logo_alignment: 'left',
          })
        }
      }
    } catch (err) {
      console.warn('Google Identity Services notice:', err)
    }
  }, [gisReady, googleClientId, isLogin])

  async function handleGoogleAuthSuccess(payload) {
    setGoogleBusy(true)
    setGoogleError('')
    try {
      const res = await googleLogin(payload)
      if (res?.success) {
        navigate('/dashboard', { replace: true })
      } else {
        setGoogleError(res?.message || 'Google account verification failed. Please try again.')
      }
    } catch (err) {
      setGoogleError(err.response?.data?.message || err.message || 'Google authentication failed.')
    } finally {
      setGoogleBusy(false)
    }
  }

  // Trigger Real Google OAuth Popup
  function triggerRealGoogleOAuth() {
    setGoogleError('')

    if (!googleClientId) {
      setConfigInput('')
      setConfigModalOpen(true)
      return
    }

    if (!window.google?.accounts?.oauth2) {
      setGoogleError('Google Identity Services is still loading. Please try again in a moment.')
      return
    }

    try {
      setGoogleBusy(true)
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error) {
            setGoogleError(tokenResponse.error_description || tokenResponse.error || 'Google Sign-In was cancelled.')
            setGoogleBusy(false)
            return
          }
          if (tokenResponse?.access_token) {
            await handleGoogleAuthSuccess({ access_token: tokenResponse.access_token })
          }
        },
        error_callback: (err) => {
          setGoogleBusy(false)
          if (err?.type !== 'popup_closed') {
            setGoogleError(err?.message || 'Google Sign-In popup encountered an issue.')
          }
        },
      })
      tokenClient.requestAccessToken({ prompt: 'select_account' })
    } catch (err) {
      setGoogleBusy(false)
      setGoogleError(err.message || 'Could not open Google Sign-In popup.')
    }
  }

  async function handleSaveClientId(e) {
    e.preventDefault()
    const trimmed = configInput.trim()
    if (!trimmed || !/^[a-zA-Z0-9._-]+\.apps\.googleusercontent\.com$/.test(trimmed)) {
      setGoogleError('Please enter a valid Google OAuth Client ID ending in .apps.googleusercontent.com.')
      return
    }
    setConfigSaving(true)
    try {
      localStorage.setItem('selffin_google_client_id', trimmed)
      setGoogleClientId(trimmed)
      setConfigModalOpen(false)
      setGoogleError('')

      // Immediately launch real Google OAuth popup
      setTimeout(() => {
        if (window.google?.accounts?.oauth2) {
          setGoogleBusy(true)
          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: trimmed,
            scope: 'openid email profile',
            callback: async (tokenResponse) => {
              if (tokenResponse?.access_token) {
                await handleGoogleAuthSuccess({ access_token: tokenResponse.access_token })
              }
            },
            error_callback: () => {
              setGoogleBusy(false)
            },
          })
          tokenClient.requestAccessToken({ prompt: 'select_account' })
        }
      }, 300)
    } catch (err) {
      setGoogleError(err.message || 'Failed to save Google Client ID.')
    } finally {
      setConfigSaving(false)
    }
  }

  function copyCurrentOrigin() {
    navigator.clipboard.writeText(window.location.origin)
    setCopiedOrigin(true)
    setTimeout(() => setCopiedOrigin(false), 2000)
  }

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
      <aside className="hidden lg:flex relative flex-col justify-between p-10 xl:p-12 bg-gradient-to-br from-[#022c22] via-[#064e3b] to-[#0b1120] text-white overflow-hidden select-none">
        {/* Ambient Emerald Glow Accents */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#10b981]/20 blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#4edea3]/15 blur-[130px] pointer-events-none" />

        {/* Top-Left Brand Logo */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" aria-label="SelfFin Home" className="inline-flex items-center focus:outline-none">
            <img alt="SelfFin Logo" src={logoDark} className="h-11 w-auto object-contain" />
          </Link>
        </div>

        {/* Center Mascot Showcase */}
        <div className="relative z-10 flex-1 flex items-center justify-center my-4">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-6 rounded-full bg-[#34d399]/20 blur-3xl pointer-events-none" />
            <img
              src={loginMascot}
              alt="SelfFin Money Mascot"
              className="relative w-full max-w-[340px] xl:max-w-[400px] h-auto object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
            />
          </div>
        </div>

        {/* Bottom-Left Editorial Copy */}
        <div className="relative z-10 flex flex-col gap-2 max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#6ffbce]/90 tracking-wide">
            <span className="w-2 h-2 rounded-full bg-[#34d399]" />
            <span>Bikram Sambat (B.S.) • NPR Ledger</span>
          </div>
          <h2 className="text-3xl xl:text-[34px] font-bold tracking-tight leading-[1.15] text-white">
            Your finances.
            <br />
            Made crystal clear.
          </h2>
        </div>
      </aside>

      {/* Right Clean Auth Form Column */}
      <main id="main-content" className="flex flex-col items-center justify-center px-6 py-6 sm:px-10 bg-surface dark:bg-slate-950 overflow-y-auto lg:overflow-hidden">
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
                : 'Track expenses & smart budgets in Bikram Sambat.'}
            </p>
          </div>

          {/* Real Google OAuth 2.0 Button */}
          <div className="w-full flex flex-col items-center gap-1.5">
            {googleError && (
              <div className="w-full text-left">
                <Alert tone="danger">{googleError}</Alert>
              </div>
            )}

            <button
              type="button"
              disabled={googleBusy}
              onClick={triggerRealGoogleOAuth}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-surface-container-lowest dark:bg-slate-900 hover:bg-surface-container-low dark:hover:bg-slate-800 border border-outline-variant/60 hover:border-outline rounded-xl text-on-surface font-medium text-sm shadow-xs hover:shadow transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
            >
              <svg className="w-[18px] h-[18px] flex-shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span className="font-medium text-on-surface">
                {googleBusy
                  ? 'Connecting to Google…'
                  : isLogin
                  ? 'Continue with Google'
                  : 'Sign up with Google'}
              </span>
            </button>

            {/* Official GIS Button container */}
            <div ref={officialBtnRef} className="hidden" id="google-official-btn"></div>
          </div>

          <div className="w-full flex items-center gap-3 opacity-60">
            <div className="h-[1px] flex-1 bg-outline-variant"></div>
            <span className="font-label-sm text-on-surface-variant uppercase tracking-wider text-[11px]">or with email</span>
            <div className="h-[1px] flex-1 bg-outline-variant"></div>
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
            <Link
              to="/"
              aria-label="Back to Home"
              className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">arrow_back</span>
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Real Google OAuth Configuration Modal */}
      <Modal
        open={configModalOpen}
        onClose={() => {
          if (!configSaving) setConfigModalOpen(false)
        }}
        title="Real Google OAuth 2.0 Setup"
        maxWidth="max-w-lg"
      >
        <div className="flex flex-col gap-4 text-left">
          <p className="font-body-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
            To enable real Google OAuth 2.0 sign-in with your Google account, Google requires an <strong>OAuth Client ID</strong> registered for this origin:
          </p>

          <div className="bg-surface-container-low dark:bg-slate-800 p-3 rounded-xl border border-outline-variant/30 space-y-2.5 text-xs text-on-surface-variant dark:text-slate-300">
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">1</span>
              <div>
                Open{' '}
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline font-medium hover:opacity-80 inline-flex items-center gap-0.5"
                >
                  Google Cloud Console Credentials
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>.
              </div>
            </div>

            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">2</span>
              <div>
                Click <strong>Create Credentials</strong> → <strong>OAuth client ID</strong> (Application type: <strong>Web application</strong>).
              </div>
            </div>

            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">3</span>
              <div className="flex-1">
                Under <strong>Authorized JavaScript origins</strong>, add:
                <div className="mt-1 flex items-center gap-2">
                  <code className="bg-surface-container dark:bg-slate-900 px-2 py-1 rounded text-primary font-mono text-[11px] border border-outline-variant/30 select-all">
                    {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'}
                  </code>
                  <button
                    type="button"
                    onClick={copyCurrentOrigin}
                    className="px-2 py-1 bg-surface-container hover:bg-surface-container-high rounded text-[11px] font-medium border border-outline-variant/40 text-on-surface cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[13px]">content_copy</span>
                    {copiedOrigin ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold flex-shrink-0">4</span>
              <div>Copy your <strong>Client ID</strong> and paste it below.</div>
            </div>
          </div>

          <form onSubmit={handleSaveClientId} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm uppercase tracking-wider text-xs text-on-surface dark:text-slate-200">
                Google OAuth Client ID
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. 1234567890-abcdefg.apps.googleusercontent.com"
                value={configInput}
                onChange={(e) => setConfigInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-surface-container-low dark:bg-slate-800 border border-outline-variant dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-primary text-on-surface dark:text-slate-100 font-mono text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => setConfigModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-outline-variant dark:border-slate-700 font-label-md text-xs hover:bg-surface-container dark:hover:bg-slate-800 text-on-surface-variant dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={configSaving}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-on-primary-container text-on-primary font-label-md text-xs font-medium shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                {configSaving ? 'Saving…' : 'Save & Launch Real Google OAuth'}
                {!configSaving && <span className="material-symbols-outlined text-[15px]">arrow_forward</span>}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  )
}
