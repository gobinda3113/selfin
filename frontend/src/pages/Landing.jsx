import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/ui'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import logo from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'
import heroMascot from '../assets/hero-mascot.svg'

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
    <div className="bg-surface font-body-md text-on-surface">
      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          50% { top: 100%; }
        }
      `}</style>
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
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
          <div className="md:hidden bg-surface border-t border-outline-variant/20 shadow-lg">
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

      <main className="w-full pt-20 bg-surface">
        <div className="flex flex-col w-full relative overflow-x-hidden">
          {/* Hero Section */}
          <section className="relative w-full min-h-[90vh] flex items-center bg-surface-container-low overflow-hidden">
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-primary-fixed/20 blur-[120px] mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-20"></div>
              <div className="absolute bottom-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-tertiary-fixed/30 blur-[150px] mix-blend-multiply dark:mix-blend-screen opacity-40 dark:opacity-15"></div>
            </div>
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
                  Track Cash &amp; Bank transactions in NPR, set smart Bikram Sambat category budgets with 80% &amp; 100% threshold alerts, and analyze visual spending reports.
                </p>
                <div className="flex flex-col sm:flex-row gap-md w-full sm:w-auto">
                  <Link to="/login" className="bg-primary text-on-primary px-2xl py-md rounded-xl font-headline-sm text-headline-sm shadow-md hover:shadow-xl hover:bg-on-primary-fixed-variant transition-all duration-300 flex items-center justify-center gap-2 group">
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

          {/* How It Works Section */}
          <section id="how-it-works" className="py-3xl bg-surface relative z-20">
            <div className="max-w-container-max mx-auto px-lg">
              <div className="text-center max-w-2xl mx-auto mb-2xl">
                <h2 className="font-headline-lg text-headline-lg text-on-surface mb-sm">Frictionless Finance</h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">From daily spending to financial freedom in three simple steps.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-xl relative">
                <div className="hidden md:block absolute top-12 left-[15%] right-[15%] h-0.5 bg-outline-variant/30 z-0"></div>
                <div className="relative z-10 flex flex-col items-center text-center group">
                  <div className="w-24 h-24 rounded-full bg-surface-container-highest shadow-sm flex items-center justify-center mb-lg group-hover:-translate-y-2 transition-transform duration-300 group-hover:shadow-md group-hover:bg-primary-container">
                    <span className="material-symbols-outlined text-4xl text-primary group-hover:text-on-primary-container transition-colors">add_circle</span>
                  </div>
                  <div className="bg-surface px-md py-xs rounded-full border border-outline-variant absolute top-0 -translate-y-1/2">
                    <span className="font-label-md text-label-md text-on-surface-variant">01</span>
                  </div>
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Record & Track Flow</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">Log Cash and Bank transactions, import bank CSV files, and track every date in native Bikram Sambat (B.S.).</p>
                </div>
                <div className="relative z-10 flex flex-col items-center text-center group mt-xl md:mt-0">
                  <div className="w-24 h-24 rounded-full bg-surface-container-highest shadow-sm flex items-center justify-center mb-lg group-hover:-translate-y-2 transition-transform duration-300 group-hover:shadow-md group-hover:bg-primary-container">
                    <span className="material-symbols-outlined text-4xl text-primary group-hover:text-on-primary-container transition-colors">pie_chart</span>
                  </div>
                  <div className="bg-surface px-md py-xs rounded-full border border-outline-variant absolute top-0 md:top-0 -translate-y-1/2">
                    <span className="font-label-md text-label-md text-on-surface-variant">02</span>
                  </div>
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Smart Category Limits</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">Auto-calculated recommended budgets based on monthly income, with active warnings at 80% and 100% capacity.</p>
                </div>
                <div className="relative z-10 flex flex-col items-center text-center group mt-xl md:mt-0">
                  <div className="w-24 h-24 rounded-full bg-surface-container-highest shadow-sm flex items-center justify-center mb-lg group-hover:-translate-y-2 transition-transform duration-300 group-hover:shadow-md group-hover:bg-primary-container">
                    <span className="material-symbols-outlined text-4xl text-primary group-hover:text-on-primary-container transition-colors">monitoring</span>
                  </div>
                  <div className="bg-surface px-md py-xs rounded-full border border-outline-variant absolute top-0 md:top-0 -translate-y-1/2">
                    <span className="font-label-md text-label-md text-on-surface-variant">03</span>
                  </div>
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Analyze & Export</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">Review income vs. expense breakdowns in Bikram Sambat, track category utilization, and export PDF statements.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Features Bento Grid */}
          <section id="features" className="py-3xl bg-surface-container-lowest">
            <div className="max-w-container-max mx-auto px-lg">
              <div className="mb-2xl flex flex-col md:flex-row md:items-end justify-between gap-lg">
                <div className="max-w-2xl">
                  <div className="font-label-md text-label-md text-primary tracking-widest uppercase mb-sm">Architecture & Capabilities</div>
                  <h2 className="font-headline-lg text-headline-lg text-on-surface">Built for smarter personal finance in Nepal.</h2>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-lg auto-rows-[minmax(300px,_auto)]">
                <div className="md:col-span-8 bg-surface-container shadow-sm hover:shadow-md transition-shadow duration-300 rounded-2xl p-xl flex flex-col relative overflow-hidden group md:min-h-[400px]">
                  <div className="relative z-20 mb-lg md:mb-xl max-w-md">
                    <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center mb-md shadow-sm">
                      <span className="material-symbols-outlined text-primary">edit_note</span>
                    </div>
                    <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Multi-Account & B.S. Calendar</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant relative z-20">Track Cash and Bank accounts seamlessly with native Bikram Sambat (B.S.) calendar filtering.</p>
                  </div>
                  <div className="relative md:absolute md:right-0 md:bottom-0 w-full md:w-[55%] max-w-[400px] h-auto md:translate-x-8 md:translate-y-8 bg-surface rounded-2xl md:rounded-none md:rounded-tl-2xl shadow-xl border border-outline-variant/20 p-md flex flex-col gap-sm md:group-hover:translate-x-2 md:group-hover:translate-y-2 transition-transform duration-500 z-10">
                    <div className="flex justify-between items-center border-b border-outline-variant/30 pb-sm">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase">Recent Items</span>
                      <span className="font-label-md text-label-md bg-primary-container text-on-primary-container px-2 py-1 rounded-full">Manual / CSV</span>
                    </div>
                    <div className="flex items-center justify-between p-sm bg-surface-container-lowest rounded-lg shadow-sm">
                      <div className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-tertiary">restaurant</span>
                        <span className="font-body-sm text-body-sm text-on-surface">Khaja & Groceries</span>
                      </div>
                      <span className="font-mono-finance text-body-sm text-on-surface">Rs. 3,500</span>
                    </div>
                    <div className="flex items-center justify-between p-sm bg-surface-container-lowest rounded-lg shadow-sm opacity-70">
                      <div className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-tertiary">bolt</span>
                        <span className="font-body-sm text-body-sm text-on-surface">Electricity & Water (Bank)</span>
                      </div>
                      <span className="font-mono-finance text-body-sm text-on-surface">Rs. 1,450</span>
                    </div>
                  </div>
                </div>
                
                <div className="md:col-span-4 bg-inverse-surface text-inverse-on-surface dark:border dark:border-slate-700/80 shadow-sm hover:shadow-lg transition-shadow duration-300 rounded-2xl p-xl flex flex-col relative overflow-hidden group">
                  <div className="relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-inverse-primary/20 flex items-center justify-center mb-md">
                      <span className="material-symbols-outlined text-inverse-primary">donut_large</span>
                    </div>
                    <h3 className="font-headline-md text-headline-md text-inverse-on-surface mb-sm">80% & 100% Budget Alerts</h3>
                    <p className="font-body-md text-body-md text-slate-300">Recommended benchmarks auto-scale with your income. Receive proactive warnings at 80% before you breach your monthly limit.</p>
                  </div>
                  <div className="mt-auto pt-xl relative z-10 flex justify-center">
                    <div className="relative w-32 h-32">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle className="text-tertiary-fixed-dim/20" cx="50" cy="50" fill="transparent" r="40" stroke="currentColor" strokeWidth="8"></circle>
                        <circle className="text-error transition-all duration-1000 ease-out" cx="50" cy="50" fill="transparent" r="40" stroke="currentColor" strokeDasharray="251.2" strokeDashoffset="50.24" strokeWidth="8"></circle>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-headline-sm text-headline-sm text-error">80%</span>
                        <span className="font-label-md text-label-md text-slate-300 uppercase text-[10px]">Warning</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-12 bg-surface-container-low shadow-sm rounded-2xl overflow-hidden flex flex-col md:flex-row border border-outline-variant/10">
                  <div className="p-xl md:w-1/2 flex flex-col justify-center">
                    <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center mb-md shadow-sm">
                      <span className="material-symbols-outlined text-primary">bar_chart</span>
                    </div>
                    <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Visual Analytics &amp; Reports</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant mb-lg">Gain practical financial clarity with category spend breakdowns, Bikram Sambat period filtering, savings rate tracking, and 1-click PDF exports.</p>
                    <ul className="space-y-sm">
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-primary text-[20px]">check</span>
                        <span className="font-body-sm text-body-sm text-on-surface">Interactive Income &amp; Expense Breakdown Charts</span>
                      </li>
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-primary text-[20px]">check</span>
                        <span className="font-body-sm text-body-sm text-on-surface">Bikram Sambat (B.S.) Month, YTD &amp; Custom Date Filtering</span>
                      </li>
                      <li className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-primary text-[20px]">check</span>
                        <span className="font-body-sm text-body-sm text-on-surface">1-Click PDF &amp; CSV statement exports</span>
                      </li>
                    </ul>
                  </div>
                  <div className="md:w-1/2 relative min-h-[300px] bg-surface-container-lowest p-lg flex items-center justify-center border-l border-outline-variant/10">
                    <div className="w-full max-w-sm h-48 flex items-end gap-2 justify-between">
                      <div className="w-1/6 bg-surface-container hover:bg-tertiary transition-colors h-[40%] rounded-t-sm relative group cursor-pointer">
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface font-label-md text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">Rs.12k</div>
                      </div>
                      <div className="w-1/6 bg-surface-container hover:bg-tertiary transition-colors h-[60%] rounded-t-sm relative group cursor-pointer">
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface font-label-md text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">Rs.18k</div>
                      </div>
                      <div className="w-1/6 bg-primary h-[90%] rounded-t-sm relative group cursor-pointer shadow-md">
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface font-label-md text-[10px] px-2 py-1 rounded opacity-100 transition-opacity">Rs.27k</div>
                      </div>
                      <div className="w-1/6 bg-surface-container hover:bg-tertiary transition-colors h-[30%] rounded-t-sm relative group cursor-pointer">
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface font-label-md text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">Rs.9k</div>
                      </div>
                      <div className="w-1/6 bg-error/80 h-[70%] rounded-t-sm relative group cursor-pointer">
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-error text-on-error font-label-md text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">Rs.21k</div>
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-lg right-lg flex justify-between px-2 font-label-md text-label-md text-on-surface-variant text-[10px]">
                      <span>Bai</span><span>Jet</span><span className="text-primary font-bold">Asar</span><span>Shr</span><span>Bha</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Trust / Security Section */}
          <section id="security" className="py-2xl bg-surface border-t border-outline-variant/10">
            <div className="max-w-container-max mx-auto px-lg">
              <div className="bg-surface-container rounded-3xl p-xl md:p-3xl flex flex-col md:flex-row items-center justify-between gap-xl relative overflow-hidden">
                <svg className="absolute right-0 top-0 h-full w-1/2 text-on-surface-variant opacity-20" preserveAspectRatio="none" viewBox="0 0 100 100">
                  <path d="M0,100 C20,50 80,50 100,0 L100,100 Z" fill="currentColor"></path>
                </svg>
                <div className="relative z-10 md:w-1/2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface shadow-sm mb-md border border-outline-variant/20">
                    <span className="material-symbols-outlined text-primary text-[16px]">lock</span>
                    <span className="font-label-md text-label-md text-on-surface-variant">Private &amp; Local-First</span>
                  </div>
                  <h2 className="font-headline-lg text-headline-lg text-on-surface mb-md">Your data is yours. Protected by design.</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-0">
                    Manual and CSV-based tracking means you never share banking passwords or SMS OTPs. Protected with PHP/MySQL prepared statements, strict user tenant isolation, and HTTP-only PHP session cookies.
                  </p>
                </div>
                <div className="relative z-10 md:w-5/12 grid grid-cols-2 gap-md w-full">
                  <div className="bg-surface p-md rounded-xl shadow-sm border border-outline-variant/10">
                    <span className="material-symbols-outlined text-primary mb-2">shield</span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface mb-1 text-[16px]">Data Isolation</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px]">Tenant-scoped DB queries</p>
                  </div>
                  <div className="bg-surface p-md rounded-xl shadow-sm border border-outline-variant/10">
                    <span className="material-symbols-outlined text-primary mb-2">enhanced_encryption</span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface mb-1 text-[16px]">Non-Custodial</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px]">Zero bank passwords stored</p>
                  </div>
                  <div className="bg-surface p-md rounded-xl shadow-sm border border-outline-variant/10">
                    <span className="material-symbols-outlined text-primary mb-2">code</span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface mb-1 text-[16px]">Sanitization</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px]">Strict parameterized queries</p>
                  </div>
                  <div className="bg-surface p-md rounded-xl shadow-sm border border-outline-variant/10">
                    <span className="material-symbols-outlined text-primary mb-2">policy</span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface mb-1 text-[16px]">Session Auth</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px]">Protected PHP login sessions</p>
                  </div>
                </div>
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
              <Link to="/login" className="inline-block bg-primary text-on-primary px-3xl py-lg rounded-xl font-headline-sm text-headline-sm shadow-xl hover:bg-primary-container hover:text-on-primary-container transition-all duration-300 transform hover:-translate-y-1">
                Create Your Free Account
              </Link>
              <p className="font-label-md text-label-md text-slate-300 mt-md uppercase tracking-wider">No bank credentials required • Free core features</p>
            </div>
          </section>
        </div>
      </main>
      
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/25">
        <div className="max-w-container-max mx-auto px-lg pt-2xl pb-lg">
          <div className="flex flex-col md:flex-row justify-between items-start gap-xl pb-2xl">
            <div className="flex flex-col gap-sm max-w-xs">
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

            <div className="flex flex-col sm:flex-row gap-xl sm:gap-3xl">
              <div className="flex flex-col gap-3">
                <h4 className="font-label-md text-xs uppercase tracking-widest text-on-surface font-bold">Support</h4>
                <ul className="space-y-2 text-body-sm text-on-surface-variant">
                  <li>
                    <a
                      href="mailto:gobinda3113@gmail.com"
                      className="hover:text-primary transition-colors"
                    >
                      gobinda3113@gmail.com
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://github.com/gobinda3113/selfin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary transition-colors"
                    >
                      GitHub
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-lg border-t border-outline-variant/25 flex flex-col sm:flex-row justify-between items-center gap-sm text-xs text-on-surface-variant">
            <span>Bikram Sambat (B.S.) • NPR Ledger</span>
            <p className="sm:text-right">© {new Date().getFullYear()} SelfFin. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}