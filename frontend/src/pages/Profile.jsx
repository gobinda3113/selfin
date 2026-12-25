import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/ui'
import { todayISO } from '../lib/format'

// Cool illustrated avatars — Nepali names, no age labels, NOT emoji — DiceBear (20 total: 12 varied + 8 older 40-70)
const AVATARS = [
  { id: 'av1', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Aarav&backgroundColor=b6e3f4,c0aede,d1d4f9', label: 'Aarav' },
  { id: 'av2', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Sita&backgroundColor=ffd5dc,ffdfbf,c0aede', label: 'Sita' },
  { id: 'av3', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Bishnu&backgroundColor=c0aede,d1d4f9,b6e3f4', label: 'Bishnu' },
  { id: 'av4', url: 'https://api.dicebear.com/9.x/notionists/svg?seed=Gopal&backgroundColor=ffdfbf,ffd5dc,b6e3f4', label: 'Gopal' },
  { id: 'av5', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Kamala&backgroundColor=b6e3f4,d1d4f9,c0aede', label: 'Kamala' },
  { id: 'av6', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Ramesh&backgroundColor=d1d4f9,c0aede,ffdfbf', label: 'Ramesh' },
  { id: 'av7', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sunita&backgroundColor=b6e3f4,ffd5dc,ffdfbf', label: 'Sunita' },
  { id: 'av8', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Hari&backgroundColor=c0aede,b6e3f4,d1d4f9', label: 'Hari' },
  { id: 'av9', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Laxmi&backgroundColor=ffdfbf,b6e3f4,ffd5dc', label: 'Laxmi' },
  { id: 'av10', url: 'https://api.dicebear.com/9.x/notionists/svg?seed=Prakash&backgroundColor=d1d4f9,ffdfbf,b6e3f4', label: 'Prakash' },
  { id: 'av11', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Shanti&backgroundColor=ffd5dc,c0aede,b6e3f4', label: 'Shanti' },
  { id: 'av12', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Krishna&backgroundColor=b6e3f4,c0aede,ffdfbf', label: 'Krishna' },
  // Added: 4 male 40-70
  { id: 'av13', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Dilli&backgroundColor=c0aede,b6e3f4,ffd5dc', label: 'Dilli' },
  { id: 'av14', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Kedar&backgroundColor=d1d4f9,ffdfbf,b6e3f4', label: 'Kedar' },
  { id: 'av15', url: 'https://api.dicebear.com/9.x/notionists/svg?seed=Narayan&backgroundColor=b6e3f4,ffd5dc,c0aede', label: 'Narayan' },
  { id: 'av16', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Tulsi&backgroundColor=ffdfbf,c0aede,d1d4f9', label: 'Tulsi' },
  // Added: 4 female 40-70
  { id: 'av17', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Radha&backgroundColor=ffd5dc,b6e3f4,c0aede', label: 'Radha' },
  { id: 'av18', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Saraswati&backgroundColor=b6e3f4,d1d4f9,ffd5dc', label: 'Saraswati' },
  { id: 'av19', url: 'https://api.dicebear.com/9.x/notionists/svg?seed=Maya&backgroundColor=c0aede,ffdfbf,b6e3f4', label: 'Maya' },
  { id: 'av20', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Durga&backgroundColor=d1d4f9,b6e3f4,ffd5dc', label: 'Durga' },
]

export default function Profile() {
  usePageTitle('Profile')
  const { user, setUser, refresh } = useAuth()

  // View vs Edit Mode State
  const [isEditing, setIsEditing] = useState(false)
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)

  // Form Fields
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [selected, setSelected] = useState('')
  const [officeName, setOfficeName] = useState('')
  const [noFixedIncome, setNoFixedIncome] = useState(false)
  const [fixedIncome, setFixedIncome] = useState('')
  const [useGoogle, setUseGoogle] = useState(false)

  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [imgError, setImgError] = useState(false)

  const isGoogleUser = user?.provider === 'google'

  useEffect(() => {
    setImgError(false)
  }, [user?.avatar, user?.google_avatar])

  // Sync state from user object
  const populateFields = (userData) => {
    if (!userData) return
    setName(userData.name || '')
    setAge(userData.age ? String(userData.age) : '')
    setSelected(userData.avatar || '')
    setOfficeName(userData.office_name || '')
    setNoFixedIncome(userData.has_fixed_income === 0)
    setFixedIncome(
      userData.fixed_income && Number(userData.fixed_income) > 0 ? String(userData.fixed_income) : ''
    )
    setUseGoogle(false)
  }

  // Fetch latest user profile on mount to guarantee fresh database state
  useEffect(() => {
    let active = true
    api.get('/profile.php')
      .then((res) => {
        if (active && res.data?.user) {
          setUser(res.data.user)
          populateFields(res.data.user)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  // Sync when user context changes (only if not actively editing)
  useEffect(() => {
    if (!isEditing) {
      populateFields(user)
    }
  }, [user, isEditing])

  useEffect(() => {
    if (!msg.text) return
    const t = setTimeout(() => setMsg({ type: '', text: '' }), 3000)
    return () => clearTimeout(t)
  }, [msg.text])

  const handleStartEdit = () => {
    populateFields(user)
    setIsEditing(true)
  }

  const handleCancel = () => {
    populateFields(user)
    setShowAvatarPicker(false)
    setIsEditing(false)
    setMsg({ type: '', text: '' })
  }

  const save = async (e) => {
    e.preventDefault()
    setMsg({ type: '', text: '' })

    if (name.trim().length < 2) {
      return setMsg({ type: 'error', text: 'Name needs at least 2 characters.' })
    }

    const sanitizedIncome = typeof fixedIncome === 'string' ? fixedIncome.replace(/,/g, '').trim() : fixedIncome
    if (!noFixedIncome && sanitizedIncome !== '' && (isNaN(Number(sanitizedIncome)) || Number(sanitizedIncome) < 0)) {
      return setMsg({ type: 'error', text: 'Fixed income must be a valid non-negative number.' })
    }

    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        age: age ? parseInt(age, 10) : null,
        office_name: officeName.trim(),
        has_fixed_income: noFixedIncome ? 0 : 1,
        fixed_income: noFixedIncome ? 0 : (parseFloat(sanitizedIncome) || 0),
      }

      if (isGoogleUser && useGoogle) {
        payload.use_google_avatar = true
      } else if (selected) {
        payload.avatar = selected
      }

      const res = await api.post('/profile.php', payload)
      if (res.data?.user) {
        setUser(res.data.user)
        populateFields(res.data.user)
      }
      await refresh?.()

      // 1. Auto-sync Financial Guidance storage with new salary
      try {
        const stored = localStorage.getItem('selffin_financial_guidance')
        if (stored) {
          const parsed = JSON.parse(stored)
          if (parsed.form) {
            parsed.form.income = String(payload.fixed_income)
            localStorage.setItem('selffin_financial_guidance', JSON.stringify({ ...parsed, isRealData: true }))
          }
        }
      } catch (storageErr) {
        // ignore
      }


      setIsEditing(false)
      setShowAvatarPicker(false)
      setMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message || 'Could not save.' })
    } finally {
      setSaving(false)
    }
  }

  const currentAvatar = isEditing
    ? (useGoogle && isGoogleUser ? user?.google_avatar : (selected || user?.avatar))
    : user?.avatar

  const initial = (user?.name || '?').charAt(0).toUpperCase()

  const hasOffice = Boolean(user?.office_name && user.office_name.trim() !== '')
  const hasIncomeConfigured = user?.has_fixed_income === 0 || (user?.fixed_income && Number(user.fixed_income) > 0)
  const hasAge = Boolean(user?.age && Number(user.age) > 0)

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-2xl mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-lg mb-3xl">
        {/* Top Navigation / Edit Toggle */}
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-body-sm font-medium text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Dashboard</span>
          </Link>

          {!isEditing && (
            <button
              onClick={handleStartEdit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-label-md font-semibold hover:shadow-md hover:bg-primary/90 transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {/* Floating Toast Notification */}
        {msg.text && (
          <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
            <div
              className={`pointer-events-auto flex items-center gap-md px-xl py-lg rounded-2xl shadow-2xl border bg-surface-container-lowest ${
                msg.type === 'success' ? 'border-primary/20' : 'border-error/20'
              } animate-[fadeIn_0.2s_ease]`}
            >
              <span
                className={`material-symbols-outlined text-[28px] ${
                  msg.type === 'success' ? 'text-primary' : 'text-error'
                }`}
              >
                {msg.type === 'success' ? 'check_circle' : 'error'}
              </span>
              <div>
                <p className="font-headline-sm text-on-surface leading-none">
                  {msg.type === 'success' ? 'Saved' : 'Check input'}
                </p>
                <p className="text-body-sm text-on-surface-variant mt-0.5">{msg.text}</p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE (Default State)                                                */}
        {/* ========================================================================= */}
        {!isEditing ? (
          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/20 flex flex-col gap-6">
            {/* User Header Section */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-surface-container-high flex items-center justify-center overflow-hidden border-4 border-primary/15 shadow-md flex-shrink-0">
                {currentAvatar && !imgError ? (
                  <img
                    src={currentAvatar}
                    alt="Your avatar"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <span className="text-4xl font-bold text-primary">{initial}</span>
                )}
              </div>

              <div className="flex flex-col gap-1 items-center sm:items-start flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                  {user?.name || 'User Profile'}
                </h1>
                <p className="text-body-md text-on-surface-variant flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">mail</span>
                  <span>{user?.email}</span>
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-2 justify-center sm:justify-start">
                  {user?.provider === 'google' && (
                    <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-primary-container/60 text-on-primary-container text-label-sm font-medium">
                      <span className="material-symbols-outlined text-[14px]">verified</span>
                      Google account linked
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Separator */}
            <div className="border-t border-outline-variant/20" />

            {/* Saved Information Section */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-on-surface font-semibold text-body-md">
                <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
                <span>Workplace &amp; Income Details</span>
              </div>

              {hasOffice || hasIncomeConfigured || hasAge ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Age Card (Only if configured) */}
                  {hasAge && (
                    <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[22px]">cake</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                          Age
                        </span>
                        <p className="text-base font-bold text-on-surface mt-0.5 truncate">
                          {user?.age} years old
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Office / Company Name Card (Only if configured) */}
                  {hasOffice && (
                    <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-primary-container/40 text-primary flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[22px]">apartment</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                          Office / Company
                        </span>
                        <p className="text-base font-bold text-on-surface mt-0.5 truncate">
                          {user?.office_name}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Income Structure Card (Only if configured) */}
                  {user?.has_fixed_income === 0 ? (
                    <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[22px]">trending_up</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                          Income Structure
                        </span>
                        <p className="text-base font-bold text-on-surface mt-0.5">
                          Variable Inflow
                        </p>
                        <span className="text-[12px] text-on-surface-variant">
                          No fixed monthly salary (freelance / business)
                        </span>
                      </div>
                    </div>
                  ) : user?.fixed_income && Number(user.fixed_income) > 0 ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[22px]">payments</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                          Fixed Monthly Income
                        </span>
                        <p className="text-base font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
                          NPR {Number(user?.fixed_income).toLocaleString()}
                        </p>
                        <span className="text-[12px] text-emerald-700/80 dark:text-emerald-400/80">
                          Per month
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                /* When no workplace or income data is entered yet, show no empty text fields, just a neat helper card */
                <div className="p-5 rounded-2xl bg-surface-container-low/50 border border-dashed border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-on-surface-variant text-[26px]">info</span>
                    <div>
                      <p className="text-body-sm font-semibold text-on-surface">No workplace or income details added yet</p>
                      <p className="text-[12px] text-on-surface-variant">Click 'Edit Profile' to add your company name and monthly income.</p>
                    </div>
                  </div>
                  <button
                    onClick={handleStartEdit}
                    className="px-4 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-label-sm font-semibold hover:bg-surface-container-highest transition-colors flex-shrink-0"
                  >
                    Add Details
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* EDIT MODE                                                                 */
          /* ========================================================================= */
          <form
            onSubmit={save}
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/20 flex flex-col gap-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-on-surface">Edit Profile</h2>
                <p className="text-body-sm text-on-surface-variant mt-0.5">
                  Update your personal info, workplace, and income setup.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg transition-colors"
                title="Cancel"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            {/* Avatar Selection Area (Compact & clean, toggleable below preview) */}
            <div className="flex flex-col items-center gap-3 p-4 sm:p-5 rounded-2xl bg-surface-container-low/50 border border-outline-variant/20">
              <div className="w-24 h-24 rounded-full bg-surface-container-high flex items-center justify-center overflow-hidden border-4 border-primary/20 shadow-sm">
                {currentAvatar && !imgError ? (
                  <img
                    src={currentAvatar}
                    alt="Your avatar"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <span className="text-3xl font-bold text-primary">{initial}</span>
                )}
              </div>

              {/* Toggle button directly below profile picture */}
              <button
                type="button"
                onClick={() => setShowAvatarPicker((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container text-on-surface text-label-sm font-medium transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showAvatarPicker ? 'expand_less' : 'palette'}
                </span>
                <span>{showAvatarPicker ? 'Hide Avatar Selector' : 'Change Avatar'}</span>
              </button>

              {/* Expandable Avatar Selector */}
              {showAvatarPicker && (
                <div className="w-full mt-2 pt-4 border-t border-outline-variant/20 flex flex-col gap-4 animate-[fadeIn_0.2s_ease]">
                  {/* Google photo option (if Google account) */}
                  {isGoogleUser && (
                    <div className="bg-surface p-3.5 rounded-xl border border-outline-variant/30 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={useGoogle}
                          onChange={(e) => setUseGoogle(e.target.checked)}
                          className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                        />
                        <span className="text-body-sm font-medium text-on-surface">Use Google profile photo</span>
                      </label>
                      {user?.google_avatar && (
                        <img
                          src={user.google_avatar}
                          alt="Google avatar"
                          className="w-10 h-10 rounded-full object-cover border border-outline-variant"
                          referrerPolicy="no-referrer"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      )}
                    </div>
                  )}

                  {/* 20 DiceBear Avatars Grid */}
                  <div className="flex flex-col gap-2">
                    <p className="text-label-sm font-semibold text-on-surface">Choose an illustrated avatar</p>
                    <div
                      className={`grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-64 overflow-y-auto p-1 ${
                        useGoogle && isGoogleUser ? 'opacity-40 pointer-events-none' : ''
                      }`}
                    >
                      {AVATARS.map((av) => {
                        const active = selected === av.url && !useGoogle
                        return (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => {
                              setSelected(av.url)
                              setUseGoogle(false)
                            }}
                            className={`relative rounded-xl p-2 flex flex-col items-center gap-1 border-2 transition-all ${
                              active
                                ? 'border-primary bg-primary-container/20 shadow-sm scale-105'
                                : 'border-outline-variant/20 bg-surface hover:border-primary/40'
                            }`}
                            aria-label={`Choose ${av.label}`}
                          >
                            <img
                              src={av.url}
                              alt={av.label}
                              className="w-12 h-12 rounded-full bg-surface-container-lowest dark:bg-slate-800 object-cover border border-outline-variant/40"
                              loading="lazy"
                            />
                            <span className="text-[11px] font-medium text-on-surface truncate max-w-[56px]">
                              {av.label}
                            </span>
                            {active && (
                              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center material-symbols-outlined text-[14px]">
                                check
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <p className="text-[11px] text-on-surface-variant">
                    Avatars provided by{' '}
                    <a
                      href="https://www.dicebear.com"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      DiceBear
                    </a>
                  </p>
                </div>
              )}
            </div>

            {/* Input Fields */}
            <div className="flex flex-col gap-4">
              {/* Display Name & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="p-name" className="block font-label-md font-semibold mb-1 text-on-surface">
                    Display Name <span className="text-error">*</span>
                  </label>
                  <input
                    id="p-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-md py-sm rounded-xl border border-outline-variant bg-surface text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. Gobinda Adhikari"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="p-age" className="block font-label-md font-semibold mb-1 text-on-surface">
                    Age (Years)
                  </label>
                  <input
                    id="p-age"
                    type="number"
                    min="1"
                    max="120"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-md py-sm rounded-xl border border-outline-variant bg-surface text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. 24"
                  />
                </div>
              </div>

              {/* Email (Read only) */}
              <div>
                <label className="block font-label-md font-semibold mb-1 text-on-surface-variant">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-md py-sm rounded-xl border border-outline-variant/30 bg-surface-container-high/40 text-on-surface-variant text-body-sm cursor-not-allowed"
                />
                <span className="text-[11px] text-on-surface-variant mt-1 block">
                  Email cannot be changed directly as it is linked to your account.
                </span>
              </div>

              {/* Workplace & Income Setup */}
              <div className="pt-3 border-t border-outline-variant/20 flex flex-col gap-4">
                <div className="flex items-center gap-1.5 text-primary font-semibold text-body-sm">
                  <span className="material-symbols-outlined text-[18px]">business_center</span>
                  <span>Workplace &amp; Income Setup</span>
                </div>

                {/* Office Name Input */}
                <div>
                  <label htmlFor="p-office" className="block font-label-md font-semibold mb-1 text-on-surface">
                    Office / Company Name
                  </label>
                  <input
                    id="p-office"
                    type="text"
                    value={officeName}
                    onChange={(e) => setOfficeName(e.target.value)}
                    className="w-full px-md py-sm rounded-xl border border-outline-variant bg-surface text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. Nabil Bank, Fusemachines, Self"
                  />
                  <span className="text-[11px] text-on-surface-variant mt-1 block">
                    Your workplace or company where you earn your primary income.
                  </span>
                </div>

                {/* Income Options */}
                <div className="bg-surface-container-low/70 p-4 rounded-xl border border-outline-variant/30 flex flex-col gap-3">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={noFixedIncome}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setNoFixedIncome(checked)
                        if (checked) setFixedIncome('')
                      }}
                      className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                    />
                    <span className="text-body-sm font-semibold text-on-surface">No fixed income</span>
                  </label>
                  <p className="text-[11px] text-on-surface-variant leading-tight">
                    Tick this if your earnings are variable, freelance, or irregular business revenue.
                  </p>

                  <div className="mt-1">
                    <label htmlFor="p-income" className="block font-label-md font-semibold mb-1 text-on-surface">
                      Fixed monthly income (NPR)
                    </label>
                    {noFixedIncome ? (
                      <input
                        disabled
                        value=""
                        placeholder="No fixed monthly income (Variable flow)"
                        className="w-full px-md py-sm rounded-xl border border-outline-variant/30 bg-surface-container-high/50 text-on-surface-variant text-body-sm cursor-not-allowed italic"
                      />
                    ) : (
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-on-surface-variant text-body-sm font-semibold">
                          NPR
                        </span>
                        <input
                          id="p-income"
                          type="number"
                          min="0"
                          step="any"
                          value={fixedIncome}
                          onChange={(e) => setFixedIncome(e.target.value)}
                          className="w-full pl-12 pr-md py-sm rounded-xl border border-outline-variant bg-surface text-on-surface font-semibold text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="e.g. 60000"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="px-4 py-2 rounded-xl border border-outline-variant bg-surface text-on-surface text-label-md font-semibold hover:bg-surface-container-low transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-label-md font-semibold hover:shadow-md hover:bg-primary/90 transition-all disabled:opacity-50 inline-flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
