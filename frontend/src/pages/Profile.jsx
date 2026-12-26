import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/ui'
import { IncomeCoinsIcon, CategoryIcon } from '../components/AppIcons'

export default function Profile() {
  usePageTitle('Profile')
  const { user, setUser } = useAuth()
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [user?.avatar, user?.google_avatar])

  useEffect(() => {
    let active = true
    api.get('/profile.php')
      .then((res) => {
        if (active && res.data?.user) {
          setUser(res.data.user)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [setUser])

  const currentAvatar = user?.avatar || user?.google_avatar
  const initial = (user?.name || '?').charAt(0).toUpperCase()

  const hasOffice = Boolean(user?.office_name && user.office_name.trim() !== '')
  const hasIncomeConfigured = user?.has_fixed_income === 0 || (user?.fixed_income && Number(user.fixed_income) > 0)
  const hasAge = Boolean(user?.age && Number(user.age) > 0)

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-2xl mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-lg mb-3xl">
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-body-sm font-medium text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Dashboard</span>
          </Link>
        </div>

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

            <div className="flex flex-col gap-1 items-center sm:items-start flex-1 min-w-0 max-w-full">
              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight break-words max-w-full">
                {user?.name || 'User Profile'}
              </h1>
              <p className="text-body-md text-on-surface-variant flex items-center justify-center sm:justify-start gap-1.5 max-w-full flex-wrap">
                <span className="material-symbols-outlined text-[18px] shrink-0">mail</span>
                <span className="break-all">{user?.email}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-2 justify-center sm:justify-start">
                {user?.provider === 'google' && (
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-label-sm font-medium">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    Google account linked
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-outline-variant/20" />

          {/* Read-only Profile Details */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-on-surface font-semibold text-body-md">
              <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
              <span>Personal &amp; Income Details</span>
            </div>

            {hasOffice || hasIncomeConfigured || hasAge ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {hasAge && (
                  <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[22px]">person</span>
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

                {hasOffice && (
                  <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[22px]">business_center</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Office / Workplace
                      </span>
                      <p className="text-base font-bold text-on-surface mt-0.5 truncate">
                        {user?.office_name}
                      </p>
                    </div>
                  </div>
                )}

                {user?.has_fixed_income === 0 ? (
                  <div className="bg-surface-container-low/70 border border-outline-variant/20 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800/90 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center flex-shrink-0 shadow-2xs">
                      <CategoryIcon name="Freelance" type="income" className="w-8 h-8" />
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
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800/90 border border-emerald-200/80 dark:border-emerald-500/30 flex items-center justify-center flex-shrink-0 shadow-2xs">
                      <IncomeCoinsIcon className="w-9 h-9" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                        Fixed Monthly Income
                      </span>
                      <p className="text-base font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
                        NPR {Number(user?.fixed_income).toLocaleString()}
                      </p>
                      <span className="text-[12px] text-emerald-700/80 dark:text-emerald-400/80">
                        Per month (Net take-home)
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-surface-container-low/50 border border-dashed border-outline-variant/40 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100/80 dark:bg-slate-800 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">info</span>
                </div>
                <div>
                  <p className="text-body-sm font-semibold text-on-surface">No personal or income details recorded</p>
                  <p className="text-[12px] text-on-surface-variant">Details entered during initial setup appear here.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
