import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { useAuth } from '../context/AuthContext'
import { getBsMonthRange, shiftBsMonth } from '../lib/nepaliDate'
import { money, percent, todayISO } from '../lib/format'
import { readUserCache, writeUserCache } from '../lib/cache'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import { CategoryIcon, Lightbulb3DIcon } from '../components/AppIcons'
import {
  calculateSuggestedBudget,
  getIncomeTier,
  getSpendingAnalysis,
} from '../lib/budgetRecommendations'

function BudgetCategoryCard({ item, effectiveIncome }) {
  const analysis = getSpendingAnalysis(item.spent, item.activeLimit, effectiveIncome, item.category_name)
  const over = item.isOver
  const warn = !over && item.spent >= item.activeLimit * 0.8
  const pct = item.activeLimit > 0 ? Math.min((item.spent / item.activeLimit) * 100, 100) : 0

  let barColor = 'bg-primary dark:bg-emerald-500'
  if (over) {
    barColor = 'bg-error dark:bg-red-500'
  } else if (warn) {
    barColor = 'bg-amber-500'
  }

  return (
    <div className="bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl p-5 border border-outline-variant/30 dark:border-slate-700/80 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col gap-3.5 group">
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${barColor}`} />

      {/* Header: icon and automatic target badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/70 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
            <CategoryIcon name={item.category_name} className="w-9 h-9" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h4 className="font-bold text-base text-on-surface dark:text-slate-100 truncate">
                {item.category_name}
              </h4>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-500/15 shrink-0"
                title={item.benchmark.tip}
              >
                <span className="material-symbols-outlined text-[13px]">adjust</span>
                Target: {item.targetPercent}% of income
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-500/15 shrink-0">
                <span className="material-symbols-outlined text-[13px]">auto_mode</span>
                Auto ({item.targetPercent}%)
              </span>
            </div>
            <span className="text-xs text-on-surface-variant dark:text-slate-400 leading-relaxed mt-0.5">
              {item.benchmark.tip}
            </span>
          </div>
        </div>
      </div>

      {/* Spending amounts and status badge */}
      <div className="flex flex-col gap-2 pt-0.5">
        <div className="flex flex-wrap justify-between items-baseline gap-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant dark:text-slate-400">Spent:</span>
            <span className={`font-mono-finance text-lg sm:text-xl font-bold ${over ? 'text-error dark:text-red-400' : 'text-on-surface dark:text-slate-100'}`}>
              {money(item.spent)}
            </span>
            <span className="text-xs text-on-surface-variant dark:text-slate-400">
              of <strong className="font-mono-finance text-on-surface dark:text-slate-200">{money(item.activeLimit)}</strong> (Suggested)
            </span>
          </div>

          <div className={`px-2.5 py-1 rounded-full text-xs flex items-center gap-1 ${
            over
              ? 'font-bold bg-error/10 text-error dark:bg-red-950/40 dark:text-red-400'
              : warn
              ? 'font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : 'font-semibold bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
          }`}>
            {(over || warn) && (
              <span className="material-symbols-outlined text-[14px]">
                {over ? 'error' : 'warning'}
              </span>
            )}
            {over
              ? `Over Limit by ${money(item.spent - item.activeLimit, { decimals: false })}`
              : `${money(item.activeLimit - item.spent, { decimals: false })} Left`}
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-surface-container-high dark:bg-slate-700/60 overflow-hidden relative">
          <div className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out ${barColor}`} style={{ width: `${pct}%` }} />
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-on-surface-variant dark:text-slate-400 gap-2 pt-0.5">
          <div className="flex items-center gap-3">
            <span>
              <strong className="text-on-surface dark:text-slate-200 font-mono-finance">{percent(item.spent, item.activeLimit)}%</strong> of limit used
            </span>
            {analysis.isOverTarget && (
              <span className="text-amber-600 dark:text-amber-400 font-semibold inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">warning</span>
                Exceeds suggested {item.targetPercent}% target
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            {effectiveIncome > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-surface-container dark:bg-slate-800 font-medium">
                {analysis.spentPercentOfIncome}% of monthly income
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const DEFAULT_BUDGET_CATEGORIES = [
  'Bills & Utilities',
  'Debt & EMI',
  'Education',
  'Entertainment',
  'Food & Dining',
  'Gifts & Charity',
  'Groceries',
  'Health',
  'Other',
  'Personal Care',
  'Rent',
  'Savings & Investments',
  'Shopping',
  'Transport',
].map((name, idx) => ({ category_id: `default-${idx}`, category_name: name, spent: 0 }))

export default function Budgets() {
  usePageTitle('Budgets')
  const { user } = useAuth()

  const [anchorDate, setAnchorDate] = useState(() => shiftBsMonth(todayISO(), 0))
  const bsRange = useMemo(() => getBsMonthRange(anchorDate), [anchorDate])
  const period = `${bsRange.bsYear}-${String(bsRange.bsMonth).padStart(2, '0')}`
  const initialCached = readUserCache(user?.id, `budgets_${period}`)
  const [budgets, setBudgets] = useState(() => initialCached?.budgets || DEFAULT_BUDGET_CATEGORIES)
  const [monthlyIncome, setMonthlyIncome] = useState(() => initialCached?.monthly_income || Number(user?.fixed_income) || 0)
  const [filterMode, setFilterMode] = useState('all')
  const [error, setError] = useState('')

  const load = useCallback(() => {
    const cached = readUserCache(user?.id, `budgets_${period}`)
    if (cached?.budgets) {
      setBudgets(cached.budgets)
      setMonthlyIncome(cached.monthly_income || Number(user?.fixed_income) || 0)
    }
    const rangeParams = bsRange
      ? `&start_date=${bsRange.startDate}&end_date=${bsRange.endDate}`
      : ''
    api.get(`/budgets.php?period=${period}${rangeParams}`)
      .then((r) => {
        setBudgets(r.data.budgets)
        const inc = Number(r.data.monthly_income) || Number(r.data.base_salary) || Number(user?.fixed_income) || 0
        setMonthlyIncome(inc)
        writeUserCache(user?.id, `budgets_${period}`, { budgets: r.data.budgets, monthly_income: inc })
      })
      .catch((err) => setError(err.message))
  }, [period, bsRange, user?.id, user?.fixed_income])

  useEffect(load, [load])

  const effectiveIncome = monthlyIncome > 0 ? monthlyIncome : (Number(user?.fixed_income) || 0)
  const activeTier = getIncomeTier(effectiveIncome > 0 ? effectiveIncome : 50000)

  const budgetList = (budgets || []).map((b) => {
    const { suggestedAmount, targetPercent, benchmark } = calculateSuggestedBudget(b.category_name, effectiveIncome)
    return {
      ...b,
      suggestedAmount,
      targetPercent,
      benchmark,
      activeLimit: suggestedAmount,
      isOver: b.spent > suggestedAmount,
    }
  })

  const totalBudget = budgetList.reduce((s, b) => s + b.activeLimit, 0)
  const totalSpent = budgetList.reduce((s, b) => s + b.spent, 0)
  const overCount = budgetList.filter((b) => b.isOver).length
  const spendingCount = budgetList.filter((b) => b.spent > 0).length

  const filteredBudgets = budgetList.filter((b) => {
    if (filterMode === 'spending') return b.spent > 0
    if (filterMode === 'over') return b.isOver
    return true
  })

  const changeMonth = (delta) => {
    setAnchorDate((d) => shiftBsMonth(d, delta))
  }

  const filterButtons = [
    { key: 'all', label: `All (${budgetList.length})` },
    { key: 'spending', label: `With Spending (${spendingCount})` },
    ...(overCount > 0 ? [{ key: 'over', label: `Over Limit (${overCount})`, danger: true }] : []),
  ]

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-lg md:pt-xl flex flex-col gap-lg pb-3xl">
        {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start flex flex-col gap-md">
            <div className="bg-gradient-to-br from-[#059669] via-[#047857] to-[#065f46] text-white rounded-2xl p-6 shadow-lg flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white/95">Total Monthly Budget</h2>
                  {effectiveIncome > 0 && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-xs">
                      {((totalBudget / effectiveIncome) * 100).toFixed(0)}% of Income
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-sm font-medium text-white/80">NPR</span>
                  <span className="text-2xl sm:text-3xl xl:text-4xl font-bold tracking-tight">{totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                {effectiveIncome > 0 && (
                  <p className="text-xs text-white/80 mt-0.5">
                    Monthly income baseline: <strong className="text-white">{money(effectiveIncome)}</strong>
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-4">
                <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-700" style={{ width: `${Math.min(totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0, 100)}%` }} />
                </div>
                <div className="grid grid-cols-2 divide-x divide-white/20">
                  <div className="flex flex-col pr-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">Total Spent</span>
                    <span className="text-base sm:text-lg font-bold font-mono-finance mt-0.5">{money(totalSpent)}</span>
                  </div>
                  <div className="flex flex-col text-right pl-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">{totalSpent > totalBudget ? 'Overspent' : 'Remaining'}</span>
                    <span className="text-base sm:text-lg font-bold font-mono-finance mt-0.5">{money(Math.abs(totalBudget - totalSpent))}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl p-5 border border-outline-variant/30 dark:border-slate-700/80 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb3DIcon className="w-6 h-6 shrink-0" />
                  <h3 className="font-bold text-base text-on-surface dark:text-slate-100">Budget Insight</h3>
                </div>
                {effectiveIncome > 0 && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/15">
                    Income: {money(effectiveIncome, { decimals: false })}
                  </span>
                )}
              </div>
              {overCount > 0 ? (
                <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs font-semibold flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                  <span>
                    Expenditure Alert: {overCount} {overCount === 1 ? 'category has' : 'categories have'} exceeded the monthly budget limit.
                  </span>
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
                  {totalBudget === 0
                    ? `No budgets set for ${bsRange.monthName} ${bsRange.bsYear} yet.`
                    : `You have used ${percent(totalSpent, totalBudget)}% of your combined budgets this month.`}
                </p>
              )}
            </div>

            <div className="w-full flex items-center justify-between gap-2 bg-surface-container-lowest dark:bg-[#1e293b] border border-outline-variant/30 dark:border-slate-700/80 rounded-2xl px-2.5 py-2 shadow-sm">
              <button aria-label="Previous month" onClick={() => changeMonth(-1)} className="p-1.5 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-700 text-on-surface-variant flex items-center cursor-pointer">
                <span className="material-symbols-outlined text-[19px]">chevron_left</span>
              </button>
              <div className="flex items-center gap-2 px-2">
                <span className="material-symbols-outlined text-primary text-[19px]">calendar_month</span>
                <span className="font-semibold text-sm text-on-surface text-center" aria-live="polite">
                  <span className="font-bold text-primary">{bsRange.monthName} {bsRange.bsYear}</span>
                </span>
              </div>
              <button aria-label="Next month" disabled={bsRange.endDate >= todayISO()} onClick={() => changeMonth(1)} className="p-1.5 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-700 text-on-surface-variant flex items-center disabled:opacity-40 cursor-pointer">
                <span className="material-symbols-outlined text-[19px]">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <div>
                <h3 className="font-headline-md text-on-surface font-bold tracking-tight">Category Breakdown</h3>
                <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5">
                  Auto-scaled dynamically for your income ({activeTier.label}: {activeTier.summary}). Note: spending is never blocked—warnings trigger at 80%+.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-container-lowest dark:bg-slate-800/90 border border-outline-variant/30 dark:border-slate-700 shadow-xs w-full sm:w-auto shrink-0">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setFilterMode(btn.key)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                      filterMode === btn.key
                        ? (btn.danger ? 'bg-error text-white shadow-xs' : 'bg-primary text-white shadow-xs')
                        : (btn.danger ? 'text-error hover:bg-error/10' : 'text-on-surface-variant hover:text-on-surface dark:hover:text-white')
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredBudgets.length === 0 ? (
              <div className="bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl p-xl border border-outline-variant/30">
                <EmptyState
                  icon="category"
                  title="No categories found"
                  hint="Try selecting All to view all categories."
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-md">
                {filteredBudgets.map((b) => (
                  <BudgetCategoryCard
                    key={b.category_id}
                    item={b}
                    effectiveIncome={effectiveIncome}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
