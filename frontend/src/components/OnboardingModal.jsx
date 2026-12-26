import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export default function OnboardingModal({ isOpen, onClose }) {
  const { user, setUser, refresh } = useAuth()

  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Form states
  const [age, setAge] = useState('')
  const [capital, setCapital] = useState('')
  const [hasFixedSalary, setHasFixedSalary] = useState(true)
  const [officeName, setOfficeName] = useState('')
  const [salary, setSalary] = useState('')
  const [foodCost, setFoodCost] = useState('')
  const [rentCost, setRentCost] = useState('')
  const [utilitiesCost, setUtilitiesCost] = useState('')
  const [transportCost, setTransportCost] = useState('')
  const [otherCost, setOtherCost] = useState('')

  if (!isOpen) return null

  const sanitizeNum = (v) => {
    if (typeof v === 'number') return v
    if (!v) return 0
    const clean = String(v).replace(/,/g, '').trim()
    const parsed = parseFloat(clean)
    return isNaN(parsed) ? 0 : parsed
  }

  const handleNext = () => {
    setError('')
    if (step === 1) {
      const parsedAge = parseInt(String(age).trim(), 10)
      if (!String(age).trim() || isNaN(parsedAge) || parsedAge < 10 || parsedAge > 110) {
        setError('Please enter your age (between 10 and 110) to continue.')
        return
      }
      const capStr = String(capital).replace(/,/g, '').trim()
      const parsedCap = parseFloat(capStr)
      if (capStr === '' || isNaN(parsedCap) || parsedCap < 0) {
        setError('Please enter your current capital (enter 0 if starting fresh).')
        return
      }
    }
    if (step === 2 && hasFixedSalary) {
      const parsedSal = sanitizeNum(salary)
      if (!String(salary).trim() || parsedSal <= 0) {
        setError('Please enter your monthly salary, or choose No fixed salary / Freelance.')
        return
      }
    }
    setStep((s) => s + 1)
  }

  const handleFinish = async () => {
    const parsedAge = parseInt(String(age).trim(), 10)
    if (!String(age).trim() || isNaN(parsedAge) || parsedAge < 10 || parsedAge > 110) {
      setStep(1)
      setError('Please enter your age (between 10 and 110) to continue.')
      return
    }
    const parsedCapital = sanitizeNum(capital)
    const parsedSalary = hasFixedSalary ? sanitizeNum(salary) : 0
    if (hasFixedSalary && parsedSalary <= 0) {
      setStep(2)
      setError('Please enter your monthly salary, or choose No fixed salary / Freelance.')
      return
    }

    setSubmitting(true)
    setError('')

    const expenses = {
      food: sanitizeNum(foodCost),
      rent: sanitizeNum(rentCost),
      utilities: sanitizeNum(utilitiesCost),
      transport: sanitizeNum(transportCost),
      other: sanitizeNum(otherCost),
    }

    try {
      const res = await api.post('/onboarding.php', {
        action: 'complete',
        age: parsedAge,
        capital: parsedCapital,
        has_fixed_income: hasFixedSalary ? 1 : 0,
        office_name: hasFixedSalary ? officeName.trim() : '',
        fixed_income: parsedSalary,
        expenses,
      })

      if (res.data?.user) {
        setUser(res.data.user)
      }
      await refresh?.()
      window.dispatchEvent(new CustomEvent('selffin:refresh_data'))
      onClose?.()
    } catch (err) {
      setError(err.message || err.response?.data?.message || 'Failed to save setup. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'there'

  return (
    <div className="min-h-screen w-full bg-surface dark:bg-slate-950 flex flex-col animate-[fadeIn_0.2s_ease]">
      {/* Minimal Setup Top Bar (no site navigation) */}
      <div className="w-full border-b border-outline-variant/20 dark:border-slate-800 bg-surface-container-lowest/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
              {step}/3
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-on-surface dark:text-slate-100 truncate">
                {step === 1 && 'Welcome & Current Capital'}
                {step === 2 && 'Monthly Income Setup'}
                {step === 3 && 'Living Expenses & Review'}
              </h2>
              <p className="text-xs text-on-surface-variant dark:text-slate-400 truncate">
                Personalize your financial tracking in under a minute
              </p>
            </div>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-2">
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1 rounded-full transition-colors ${
                  s <= step ? 'bg-primary' : 'bg-outline-variant/30 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Full-Screen Centered Setup Container */}
      <main className="flex-1 w-full flex items-start sm:items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl bg-surface-container-lowest dark:bg-[#1e293b] rounded-3xl border border-outline-variant/30 dark:border-slate-700 shadow-xl overflow-hidden flex flex-col">
          {/* Setup Body / Steps */}
          <div className="p-6 sm:p-8 flex-1 flex flex-col gap-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-error/10 border border-error/20 text-error text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 1: Age & Capital                                                     */}
          {/* ========================================================================= */}
          {step === 1 && (
            <div className="flex flex-col gap-5 animate-[fadeIn_0.2s_ease]">
              <div>
                <h3 className="text-xl font-bold text-on-surface dark:text-slate-100 tracking-tight">
                  Welcome, {firstName}! 👋
                </h3>
                <p className="text-body-sm text-on-surface-variant dark:text-slate-400 mt-1 leading-relaxed">
                  Let's start by getting a clear picture of your current baseline.
                </p>
              </div>

              {/* Question Card: Your Age */}
              <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 border border-outline-variant/30 dark:border-slate-700 shadow-xs flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">cake</span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-on-surface dark:text-slate-100">Your Age *</span>
                    <p className="text-[11px] text-on-surface-variant dark:text-slate-400">
                      Required profile detail (10–110 years).
                    </p>
                  </div>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="10"
                    max="110"
                    required
                    placeholder="e.g. 24"
                    value={age}
                    onChange={(e) => { setAge(e.target.value); setError('') }}
                    className="w-full h-11 px-4 rounded-xl border border-outline-variant/40 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 placeholder:text-on-surface-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Question Card: Current Capital / Money in Hand */}
              <div className="p-5 rounded-2xl bg-surface-container-low/80 dark:bg-slate-800/80 border border-outline-variant/30 dark:border-slate-700 shadow-xs flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
                  </div>
                  <div className="flex flex-col">
                    <h4 className="text-sm font-bold text-on-surface dark:text-slate-100">
                      Current Capital / Money in Hand *
                    </h4>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 leading-relaxed">
                      How much money do you currently have? (Total bank balance and cash combined. Enter 0 if starting fresh.)
                    </p>
                  </div>
                </div>

                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-sm text-on-surface-variant dark:text-slate-400">
                    NPR
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    placeholder="e.g. 50000"
                    value={capital}
                    onChange={(e) => { setCapital(e.target.value); setError('') }}
                    className="w-full h-12 pl-16 pr-4 rounded-xl border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 placeholder:text-on-surface-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-base font-semibold"
                  />
                </div>

                {/* Quick Capital Preset Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-on-surface-variant dark:text-slate-400 font-medium">Quick select:</span>
                  {[10000, 25000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCapital(String(amt))}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-container-high dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 hover:bg-primary/10 hover:text-primary transition-colors border border-outline-variant/30 dark:border-slate-700 cursor-pointer"
                    >
                      NPR {amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: Monthly Salary                                                    */}
          {/* ========================================================================= */}
          {step === 2 && (
            <div className="flex flex-col gap-5 animate-[fadeIn_0.2s_ease]">
              <div>
                <h3 className="text-xl font-bold text-on-surface dark:text-slate-100 tracking-tight">
                  Monthly Income Setup
                </h3>
                <p className="text-body-sm text-on-surface-variant dark:text-slate-400 mt-1 leading-relaxed">
                  Tell us whether you receive a fixed monthly salary or variable income.
                </p>
              </div>

              {/* Segmented Option / Checkbox */}
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => { setHasFixedSalary(true); setError('') }}
                  className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3.5 transition-all ${
                    hasFixedSalary
                      ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-xs'
                      : 'border-outline-variant/30 dark:border-slate-700 bg-surface dark:bg-slate-900 hover:border-primary/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[24px] mt-0.5 ${
                      hasFixedSalary ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {hasFixedSalary ? 'radio_button_checked' : 'radio_button_unchecked'}
                  </span>
                  <div>
                    <p className="font-bold text-base text-on-surface dark:text-slate-100">
                      Yes, I have a fixed monthly salary
                    </p>
                    <p className="text-body-sm text-on-surface-variant dark:text-slate-400 mt-0.5">
                      Enter your net after-tax (excluding tax) salary. It will auto-reflect in your monthly balance.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHasFixedSalary(false)
                    setSalary('')
                    setOfficeName('')
                    setError('')
                  }}
                  className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3.5 transition-all ${
                    !hasFixedSalary
                      ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-xs'
                      : 'border-outline-variant/30 dark:border-slate-700 bg-surface dark:bg-slate-900 hover:border-primary/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[24px] mt-0.5 ${
                      !hasFixedSalary ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {!hasFixedSalary ? 'radio_button_checked' : 'radio_button_unchecked'}
                  </span>
                  <div>
                    <p className="font-bold text-base text-on-surface dark:text-slate-100">
                      No fixed salary / Freelance / Business
                    </p>
                    <p className="text-body-sm text-on-surface-variant dark:text-slate-400 mt-0.5">
                      My income varies from month to month or comes from multiple sources.
                    </p>
                  </div>
                </button>
              </div>

              {/* Salary Amount & Optional Workplace (Only if hasFixedSalary is true) */}
              {hasFixedSalary && (
                <div className="flex flex-col gap-3.5 pt-2 animate-[fadeIn_0.2s_ease]">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-label-md font-semibold text-on-surface dark:text-slate-200 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">payments</span>
                      <span>Monthly Salary (Take-Home / Excluding Tax) *</span>
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-4 font-bold text-sm text-on-surface-variant dark:text-slate-400">
                        NPR
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="500"
                        required
                        placeholder="e.g. 45000"
                        value={salary}
                        onChange={(e) => { setSalary(e.target.value); setError('') }}
                        className="w-full h-12 pl-16 pr-4 rounded-xl border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 placeholder:text-on-surface-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-base font-semibold"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-label-md font-semibold text-on-surface dark:text-slate-200 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">apartment</span>
                      <span>Workplace / Office Name (Optional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="e.g. Acme Nepal Pvt. Ltd."
                      value={officeName}
                      onChange={(e) => setOfficeName(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 placeholder:text-on-surface-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 3: Monthly Living Costs                                              */}
          {/* ========================================================================= */}
          {step === 3 && (
            <div className="flex flex-col gap-5 animate-[fadeIn_0.2s_ease]">
              <div>
                <h3 className="text-xl font-bold text-on-surface dark:text-slate-100 tracking-tight">
                  Monthly Living Costs
                </h3>
                <p className="text-body-sm text-on-surface-variant dark:text-slate-400 mt-1 leading-relaxed">
                  Rough estimates of your essential monthly expenses. You can adjust anytime later.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Question Card: Food & Groceries */}
                <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 border border-outline-variant/30 dark:border-slate-700 flex flex-col justify-between gap-3 hover:border-red-400/40 transition-all shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">restaurant</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-on-surface dark:text-slate-100 uppercase tracking-wider">
                        Food &amp; Groceries
                      </h4>
                      <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-0.5">
                        Monthly groceries, food, snacks &amp; dining
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 font-semibold text-xs text-on-surface-variant dark:text-slate-400">NPR</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 8000"
                      value={foodCost}
                      onChange={(e) => setFoodCost(e.target.value)}
                      className="w-full h-10 pl-12 pr-3 rounded-xl border border-outline-variant/40 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 text-sm font-semibold focus:border-primary outline-none"
                    />
                  </div>
                </div>

                {/* Question Card: Rent / Room (0 if own home) */}
                <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 border border-outline-variant/30 dark:border-slate-700 flex flex-col justify-between gap-3 hover:border-blue-400/40 transition-all shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">home</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-on-surface dark:text-slate-100 uppercase tracking-wider">
                        Rent / Room (0 if own home)
                      </h4>
                      <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-0.5">
                        Apartment, flat rent, or 0 if living in own home
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 font-semibold text-xs text-on-surface-variant dark:text-slate-400">NPR</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 10000"
                      value={rentCost}
                      onChange={(e) => setRentCost(e.target.value)}
                      className="w-full h-10 pl-12 pr-3 rounded-xl border border-outline-variant/40 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 text-sm font-semibold focus:border-primary outline-none"
                    />
                  </div>
                </div>

                {/* Question Card: Electricity, WiFi, Water */}
                <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 border border-outline-variant/30 dark:border-slate-700 flex flex-col justify-between gap-3 hover:border-amber-400/40 transition-all shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">bolt</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-on-surface dark:text-slate-100 uppercase tracking-wider">
                        Electricity, WiFi, Water
                      </h4>
                      <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-0.5">
                        Electricity bills, internet/Wi-Fi, and water
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 font-semibold text-xs text-on-surface-variant dark:text-slate-400">NPR</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 2500"
                      value={utilitiesCost}
                      onChange={(e) => setUtilitiesCost(e.target.value)}
                      className="w-full h-10 pl-12 pr-3 rounded-xl border border-outline-variant/40 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 text-sm font-semibold focus:border-primary outline-none"
                    />
                  </div>
                </div>

                {/* Question Card: Transport & Fuel */}
                <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 border border-outline-variant/30 dark:border-slate-700 flex flex-col justify-between gap-3 hover:border-emerald-400/40 transition-all shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">directions_car</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-on-surface dark:text-slate-100 uppercase tracking-wider">
                        Transport &amp; Fuel
                      </h4>
                      <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-0.5">
                        Petrol, diesel, public transit &amp; ride shares
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 font-semibold text-xs text-on-surface-variant dark:text-slate-400">NPR</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 2000"
                      value={transportCost}
                      onChange={(e) => setTransportCost(e.target.value)}
                      className="w-full h-10 pl-12 pr-3 rounded-xl border border-outline-variant/40 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 text-sm font-semibold focus:border-primary outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Summary Preview Box */}
              <div className="p-4 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/60 border border-outline-variant/30 dark:border-slate-700 flex flex-col gap-2 mt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-400">
                  Setup Summary
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                  <div>
                    <span className="text-on-surface-variant dark:text-slate-400">Starting Capital: </span>
                    <span className="font-bold text-on-surface dark:text-slate-100">
                      NPR {sanitizeNum(capital).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant dark:text-slate-400">Monthly Inflow: </span>
                    <span className="font-bold text-on-surface dark:text-slate-100">
                      {hasFixedSalary && sanitizeNum(salary) > 0
                        ? `NPR ${sanitizeNum(salary).toLocaleString()}`
                        : 'Variable'}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant dark:text-slate-400">Est. Living Costs: </span>
                    <span className="font-bold text-primary">
                      NPR {(sanitizeNum(foodCost) + sanitizeNum(rentCost) + sanitizeNum(utilitiesCost) + sanitizeNum(transportCost)).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

          {/* Setup Footer / Navigation Buttons */}
          <div className="px-6 py-4 sm:px-8 sm:py-5 border-t border-outline-variant/20 dark:border-slate-700/60 flex items-center justify-between bg-surface-container-low/40 dark:bg-slate-800/40">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                disabled={submitting}
                className="px-4 py-2 rounded-xl border border-outline-variant/40 dark:border-slate-700 bg-surface dark:bg-slate-800 text-on-surface dark:text-slate-200 text-label-md font-semibold hover:bg-surface-container transition-all cursor-pointer"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary text-label-md font-semibold hover:shadow-md hover:bg-primary/90 transition-all shadow-sm cursor-pointer"
              >
                <span>Continue</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary text-label-md font-semibold hover:shadow-md hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                    <span>Saving Setup...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    <span>Complete Setup</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
