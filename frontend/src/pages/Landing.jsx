import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/ui'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import logo from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'
import heroMascot from '../assets/hero-mascot.svg'
import calendar3dIcon from '../assets/calendar-3d.png'
import { Download3DIcon } from '../components/AppIcons'

export default function Landing() {
  usePageTitle('Welcome to SelfFin')
  const { user } = useAuth()
  const { theme } = usePreferences()
  const avatarUrl = user?.avatar || user?.google_avatar
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const scrollToTop = () => {
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToSection = (id) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }
  
  return (
    <div className="bg-[#fefce8] dark:bg-slate-950 font-body-md text-on-surface">
      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          50% { top: 100%; }
        }
      `}</style>
      <header className="fixed top-0 w-full z-50 bg-[#fefce8]/90 dark:bg-slate-950/85 backdrop-blur-xl border-b border-amber-200/50 dark:border-slate-800/60 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-20 max-w-container-max mx-auto px-lg flex items-center justify-between">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="flex items-center gap-sm cursor-pointer focus:outline-none"
          >
            <img alt="SelfFin logo" className="h-14 w-auto object-contain" src={theme === 'dark' ? logoDark : logo} />
          </button>
          <nav className="hidden md:flex items-center gap-xl">
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="text-body-md text-on-surface-variant hover:text-primary transition-colors cursor-pointer">How It Works</button>
            <button type="button" onClick={() => scrollToSection('features')} className="text-body-md text-on-surface-variant hover:text-primary transition-colors cursor-pointer">Features</button>
          </nav>
          <div className="flex items-center gap-md">
            {user ? (
              <>
                <Link to="/dashboard" className="hidden md:inline-flex px-lg py-sm bg-primary text-on-primary rounded-xl hover:shadow-md">Dashboard</Link>
                <div className="relative">
                  <button
                    onClick={()=>setProfileOpen(!profileOpen)}
                    className="flex items-center gap-2 py-1 px-1.5 md:pr-2.5 rounded-full hover:bg-surface-container-high transition-all border border-outline-variant/30 group"
                  >
                    <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-primary/20 flex items-center justify-center bg-surface-container-high flex-shrink-0">
                      {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-primary text-sm">{(user.name||'?').charAt(0).toUpperCase()}</span>}
                    </div>
                    {user?.name && (
                      <span className="hidden sm:inline-block font-semibold text-body-sm text-on-surface max-w-[120px] truncate group-hover:text-primary transition-colors">
                        {user.name.trim().split(/\s+/)[0]}
                      </span>
                    )}
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary transition-colors hidden sm:inline-block">
                      {profileOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 top-11 w-56 bg-surface-container-lowest border border-outline/30 rounded-xl shadow-lg p-2">
                      <p className="px-2 py-1 font-semibold truncate">{user.name}</p>
                      <p className="px-2 pb-2 text-body-sm text-on-surface-variant truncate">{user.email}</p>
                      <Link to="/dashboard" onClick={()=>setProfileOpen(false)} className="flex items-center gap-2 px-2 py-2 hover:bg-surface-container-high rounded-lg text-body-sm"><span className="material-symbols-outlined text-[18px]">dashboard</span> Back to Dashboard</Link>
                      <Link to="/dashboard/profile" onClick={()=>setProfileOpen(false)} className="flex items-center gap-2 px-2 py-2 hover:bg-surface-container-high rounded-lg text-body-sm"><span className="material-symbols-outlined text-[18px]">person</span> View Profile</Link>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link className="hidden md:inline-flex px-lg py-sm font-label-md text-label-md border border-outline text-on-surface rounded-xl hover:bg-surface-container-high transition-all" to="/login">Login</Link>
            )}
            <button className="md:hidden p-2 rounded-lg hover:bg-surface-container-high" onClick={()=>setMobileMenuOpen(!mobileMenuOpen)} aria-label="Menu">
              <span className="material-symbols-outlined">{mobileMenuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#fefce8] dark:bg-slate-950 border-t border-amber-200/50 dark:border-outline-variant/20 shadow-lg">
            <nav className="flex flex-col px-lg py-md gap-3">
              <button type="button" onClick={()=>{setMobileMenuOpen(false); scrollToSection('how-it-works')}} className="py-2 text-left text-on-surface-variant hover:text-primary cursor-pointer">How It Works</button>
              <button type="button" onClick={()=>{setMobileMenuOpen(false); scrollToSection('features')}} className="py-2 text-left text-on-surface-variant hover:text-primary cursor-pointer">Features</button>
              {user ? (
                <>
                  <Link to="/dashboard" onClick={()=>setMobileMenuOpen(false)} className="mt-2 w-full text-center px-lg py-sm bg-primary text-on-primary rounded-xl">Back to Dashboard</Link>
                  <Link to="/dashboard/profile" onClick={()=>setMobileMenuOpen(false)} className="w-full text-center px-lg py-sm border border-outline rounded-xl">Profile</Link>
                </>
              ) : (
                <Link to="/login" onClick={()=>setMobileMenuOpen(false)} className="mt-2 w-full text-center px-lg py-sm bg-primary text-on-primary rounded-xl">Login</Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="w-full pt-20 bg-[#fefce8] dark:bg-slate-950">
        <div className="flex flex-col w-full relative overflow-x-hidden">
          {/* Hero Section (soft light-yellow theme matching main backdrop) */}
          <section className="relative w-full min-h-[90vh] flex items-center bg-[#fefce8] dark:bg-slate-950 overflow-hidden">
            <div className="max-w-container-max mx-auto px-lg w-full relative z-10 grid grid-cols-1 md:grid-cols-12 gap-lg pt-2xl md:pt-0 items-center">
              <div className="md:col-span-7 flex flex-col justify-center items-start">
                <h1 className="text-3xl sm:text-4xl md:text-display-lg font-bold text-on-surface mb-lg max-w-2xl leading-tight">
                  Take Control of Your <br className="hidden md:block"/>
                  <span className="relative inline-block">
                    <span className="relative z-10 text-primary">Finances.</span>
                    <svg className="absolute bottom-1 left-0 w-full h-3 text-primary-fixed-dim -z-10 opacity-70" preserveAspectRatio="none" viewBox="0 0 100 10">
                      <path d="M0,8 Q50,0 100,8 L100,10 L0,10 Z" fill="currentColor"></path>
                    </svg>
                  </span>
                </h1>
                <p className="font-body-lg text-body-lg text-on-surface-variant mb-xl max-w-xl">
                  Track Cash &amp; Bank transactions in NPR, view auto-calculated Bikram Sambat category budgets, and analyze visual spending reports.
                </p>
                <div className="flex flex-col sm:flex-row gap-md w-full sm:w-auto">
                  <Link to="/login" className="bg-primary text-on-primary px-xl sm:px-2xl py-md rounded-xl font-headline-sm text-base sm:text-headline-sm shadow-md hover:shadow-xl hover:bg-on-primary-fixed-variant transition-all duration-300 flex items-center justify-center gap-2 group">
                    Get Started for Free
                    <span className="material-symbols-outlined transform group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </Link>
                </div>
              </div>

              <div className="md:col-span-5 flex items-center justify-center relative pb-xl md:pb-0">
                <img
                  src={heroMascot}
                  alt="SelfFin Money Stack Mascot"
                  className="w-full max-w-[320px] sm:max-w-[380px] md:max-w-[460px] h-auto object-contain drop-shadow-xl select-none"
                />
              </div>
            </div>
          </section>

          {/* How It Works Section (light-yellow backdrop with 3 soft lavender bordered cards) */}
          <section id="how-it-works" className="py-2xl sm:py-3xl bg-[#fef9d8]/65 dark:bg-slate-900 border-y border-amber-200/70 dark:border-slate-800 relative z-20 scroll-mt-20">
            <div className="max-w-container-max mx-auto px-lg flex flex-col gap-xl">
              <div className="text-center max-w-2xl mx-auto">
                <h2 className="font-headline-lg text-headline-lg text-on-surface mb-sm">Frictionless Finance</h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">From daily spending to financial clarity in three simple steps.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
                <article className="bg-[#f3edff] dark:bg-slate-950 border border-violet-200/85 dark:border-slate-800 rounded-2xl p-xl flex flex-col gap-md h-full shadow-xs hover:shadow-md transition-shadow">
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-violet-100 dark:bg-slate-800 text-violet-700 dark:text-violet-300">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">add_circle</span>
                  </span>
                  <h3 className="font-headline-md text-title-lg font-semibold text-on-surface">Record &amp; Track Flow</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Log Cash and Bank transactions, import bank CSV files, and track every date in native Bikram Sambat (B.S.).
                  </p>
                </article>

                <article className="bg-[#f3edff] dark:bg-slate-950 border border-violet-200/85 dark:border-slate-800 rounded-2xl p-xl flex flex-col gap-md h-full shadow-xs hover:shadow-md transition-shadow">
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-violet-100 dark:bg-slate-800 text-violet-700 dark:text-violet-300">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">tune</span>
                  </span>
                  <h3 className="font-headline-md text-title-lg font-semibold text-on-surface">Smart Category Limits</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Auto-calculated recommended budgets based on monthly income to keep category spending clear.
                  </p>
                </article>

                <article className="bg-[#f3edff] dark:bg-slate-950 border border-violet-200/85 dark:border-slate-800 rounded-2xl p-xl flex flex-col gap-md h-full shadow-xs hover:shadow-md transition-shadow">
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-violet-100 dark:bg-slate-800 text-violet-700 dark:text-violet-300">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">description</span>
                  </span>
                  <h3 className="font-headline-md text-title-lg font-semibold text-on-surface">Review &amp; Export</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Review clean income and expense ledgers in Bikram Sambat, check category limits, and export CSV statements.
                  </p>
                </article>
              </div>
            </div>
          </section>

          {/* Features Bento Grid (Light-Yellow Page + Soft Lavender & Emerald Cards) */}
          <section id="features" className="py-2xl sm:py-3xl bg-[#fefce8] dark:bg-slate-950 scroll-mt-20">
            <div className="max-w-container-max mx-auto px-lg flex flex-col gap-xl">
              <div className="max-w-2xl">
                <div className="font-label-md text-label-md text-primary tracking-widest uppercase mb-sm">Architecture &amp; Capabilities</div>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">Built for smarter personal finance in Nepal.</h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
                {/* Bikram Sambat Calendar Card (Soft Lavender Theme + 3D Calendar Icon) */}
                <article className="lg:col-span-7 bg-[#f3edff] dark:bg-slate-900 border border-violet-200/85 dark:border-slate-800 rounded-2xl p-xl flex flex-col justify-between gap-lg shadow-xs">
                  <div className="flex flex-col gap-sm">
                    <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-violet-200/80 dark:border-slate-700 flex items-center justify-center p-1.5 shadow-xs">
                      <img src={calendar3dIcon} alt="Bikram Sambat Calendar" className="w-full h-full object-contain" />
                    </div>
                    <h3 className="font-headline-md text-headline-md text-on-surface">Bikram Sambat (B.S.) Calendar</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-prose">
                      Track income, expenses, and monthly budgets natively with interactive Bikram Sambat (B.S.) month and year filtering.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950 border border-violet-200/80 dark:border-slate-800 rounded-xl p-md flex flex-col gap-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Recent Items</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-xs font-semibold">
                        Manual / CSV
                      </span>
                    </div>
                    <div className="flex flex-col divide-y divide-violet-100 dark:divide-slate-800">
                      <div className="py-2.5 flex items-center justify-between gap-md">
                        <span className="font-body-md text-body-sm text-on-surface">Khaja &amp; Groceries</span>
                        <span className="font-mono-finance text-body-sm text-on-surface tabular-nums">Rs. 3,500</span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-md">
                        <span className="font-body-md text-body-sm text-on-surface">Electricity &amp; Water (Bank)</span>
                        <span className="font-mono-finance text-body-sm text-on-surface tabular-nums">Rs. 1,450</span>
                      </div>
                    </div>
                  </div>
                </article>

                {/* Auto-Scaled Budgets Card (Emerald Add-Transaction Theme, Progress Bars, No Donut Chart) */}
                <article className="lg:col-span-5 bg-gradient-to-br from-[#006c49] via-[#047857] to-[#065f46] text-white rounded-2xl p-xl flex flex-col justify-between gap-lg shadow-md relative overflow-hidden">
                  <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                  <div className="relative z-10 flex flex-col gap-sm">
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm text-white">
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">account_balance</span>
                    </span>
                    <h3 className="font-headline-md text-headline-md text-white">Auto-Scaled Budgets</h3>
                    <p className="font-body-md text-body-md text-white/85 leading-relaxed">
                      Monthly category limits scale with your income and show remaining headroom in clean NPR figures.
                    </p>
                  </div>

                  <div className="relative z-10 bg-black/15 backdrop-blur-xs border border-white/15 rounded-xl p-md flex flex-col gap-md">
                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-medium text-white">Groceries</span>
                        <span className="font-mono-finance text-xs text-white/95 tabular-nums">Rs. 12,000 / 15,000</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full w-4/5 bg-white rounded-full"></div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-medium text-white">Utilities</span>
                        <span className="font-mono-finance text-xs text-white/85 tabular-nums">Rs. 4,200 / 6,000</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full w-2/3 bg-[#6ffbce] rounded-full"></div>
                      </div>
                    </div>
                  </div>
                </article>

                {/* Clean Statements & Exports Card (Soft Lavender & 3D Download Icon) */}
                <article className="lg:col-span-12 bg-[#f3edff] dark:bg-slate-900 border border-violet-200/85 dark:border-slate-800 rounded-2xl p-xl grid grid-cols-1 lg:grid-cols-12 gap-xl items-center shadow-xs">
                  <div className="lg:col-span-6 flex flex-col gap-md">
                    <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-violet-200/80 dark:border-slate-700 flex items-center justify-center p-1 shadow-xs">
                      <Download3DIcon className="w-10 h-10" />
                    </div>
                    <h3 className="font-headline-md text-headline-md text-on-surface">Clean Statements &amp; Exports</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-prose">
                      Gain practical financial clarity with structured category summaries, Bikram Sambat period filtering, savings rate tracking, and 1-click CSV exports.
                    </p>
                    <ul className="flex flex-col gap-sm pt-xs">
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">check_circle</span>
                        <span className="font-body-md text-body-sm text-on-surface">Structured Income &amp; Expense Ledgers</span>
                      </li>
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">check_circle</span>
                        <span className="font-body-md text-body-sm text-on-surface">Bikram Sambat (B.S.) Month, YTD &amp; Custom Filtering</span>
                      </li>
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">check_circle</span>
                        <span className="font-body-md text-body-sm text-on-surface">1-Click CSV Statement Exports</span>
                      </li>
                    </ul>
                  </div>

                  {/* Clean Period Summary Table */}
                  <div className="lg:col-span-6 bg-white dark:bg-slate-950 border border-violet-200/80 dark:border-slate-800 rounded-xl p-lg flex flex-col gap-md">
                    <div className="flex items-center justify-between pb-sm border-b border-violet-100 dark:border-slate-800">
                      <span className="font-label-md text-sm font-semibold text-on-surface">B.S. Period Summary</span>
                      <span className="font-label-md text-xs text-on-surface-variant">FY 2082/83</span>
                    </div>
                    <div className="flex flex-col divide-y divide-violet-100 dark:divide-slate-800">
                      <div className="py-3 grid grid-cols-3 items-center gap-md">
                        <span className="font-label-md text-sm font-medium text-on-surface">Baisakh</span>
                        <span className="font-mono-finance text-sm text-on-surface-variant tabular-nums text-right">Rs. 24,100</span>
                        <span className="font-label-md text-xs font-semibold text-primary text-right">On Budget</span>
                      </div>
                      <div className="py-3 grid grid-cols-3 items-center gap-md">
                        <span className="font-label-md text-sm font-medium text-on-surface">Jestha</span>
                        <span className="font-mono-finance text-sm text-on-surface-variant tabular-nums text-right">Rs. 26,800</span>
                        <span className="font-label-md text-xs font-semibold text-primary text-right">On Budget</span>
                      </div>
                      <div className="py-3 grid grid-cols-3 items-center gap-md">
                        <span className="font-label-md text-sm font-medium text-on-surface">Asar</span>
                        <span className="font-mono-finance text-sm font-semibold text-on-surface tabular-nums text-right">Rs. 27,400</span>
                        <span className="font-label-md text-xs font-semibold text-primary text-right">67.8% Saved</span>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section id="cta" className="py-3xl bg-inverse-surface text-inverse-on-surface dark:border-t dark:border-slate-800 relative overflow-hidden">
            <div className="absolute inset-0 z-0 opacity-10" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAeWX0CkO32XZyrMJ9qhc7_xbadJxH6OP3tDN-2a2r6ebcLn7HV4dsOPEGaD2kqjjm0FpvFaY23xY0euMNGc6ZhE2NdKz8Qsg_RZiSk2U-ErrfZByPVNIsdEZ-GbsNGzHF1bWIWL4hiLlqxpsDZUwL1GmrYoxMJp2XRLR3zKEZf-ua1BnyrJquFlWGrAiZIbDg1II6QzmDp-ZcfmI4pOWaWtZTdlX3psasTQW9FsaGvsmDVGyeSedcmGA')", backgroundSize: 'cover', backgroundPosition: 'center' }}></div>
            <div className="max-w-4xl mx-auto px-lg relative z-10 text-center">
              <h2 className="text-2xl sm:text-4xl md:text-display-lg font-bold text-inverse-on-surface mb-md">Ready for Financial Clarity?</h2>
              <p className="font-body-lg text-body-lg text-slate-300 mb-xl max-w-2xl mx-auto">
                Join individuals and families across Nepal who use SelfFin to track cash flow, stay on budget, analyze spending, and build wealth.
              </p>
              <Link to="/login" className="inline-block w-full sm:w-auto bg-primary text-on-primary px-xl sm:px-3xl py-md sm:py-lg rounded-xl font-headline-sm text-base sm:text-headline-sm shadow-xl hover:bg-primary-container hover:text-on-primary-container transition-all duration-300 transform hover:-translate-y-1">
                Create Your Free Account
              </Link>
              <p className="font-label-md text-label-md text-slate-300 mt-md uppercase tracking-wider">No bank credentials required • Free to use</p>
            </div>
          </section>
        </div>
      </main>
      
      <footer className="w-full bg-[#fef9d8]/65 dark:bg-slate-900 border-t border-amber-200/60 dark:border-slate-800">
        <div className="max-w-container-max mx-auto px-4 sm:px-lg pt-xl sm:pt-2xl pb-lg">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-lg sm:gap-xl pb-lg sm:pb-2xl">
            <div className="flex flex-col gap-sm max-w-xs w-full">
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Scroll to top"
                className="flex items-center cursor-pointer focus:outline-none self-start"
              >
                <img alt="SelfFin logo" className="h-10 w-auto object-contain" src={theme === 'dark' ? logoDark : logo} />
              </button>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                Personal finance management in NPR with native Bikram Sambat (B.S.) dates and smart monthly budgets.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-lg sm:gap-3xl w-full sm:w-auto">
              <div className="flex flex-col gap-2.5">
                <h4 className="font-label-md text-xs uppercase tracking-widest text-on-surface font-bold">Support</h4>
                <ul className="space-y-1 text-body-sm text-on-surface-variant">
                  <li>
                    <a
                      href="mailto:gobinda3113@gmail.com"
                      className="inline-flex items-center py-1 hover:text-primary transition-colors break-all"
                    >
                      gobinda3113@gmail.com
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://github.com/gobinda3113/selfin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center py-1 hover:text-primary transition-colors"
                    >
                      GitHub
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-lg border-t border-outline-variant/25 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-sm text-xs text-on-surface-variant">
            <span>Bikram Sambat (B.S.) • NPR Ledger</span>
            <p className="sm:text-right">© {new Date().getFullYear()} SelfFin. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}