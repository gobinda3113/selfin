import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/ui'
import { money, moneyCompact, todayISO } from '../lib/format'
import { formatDate } from '../lib/nepaliDate'
import { DonutChart, IncomeExpenseBarChart } from '../components/Charts'
import {
  SafeVaultIcon,
  IncomeCoinsIcon,
  SpentReceiptIcon,
  CategoryIcon,
} from '../components/AppIcons'
import { EmptyState } from '../components/ui/EmptyState'

const DONUT_COLORS = ['#10b981', '#059669', '#4edea3', '#3b82f6', '#f59e0b', '#9ba2bb']

export default function Dashboard() {
  usePageTitle('Dashboard')
  const { user } = useAuth()
  const navigate = useNavigate()
  const cacheKey = user?.id ? `selffin_dash_cache_${user.id}` : ''
  const [data, setData] = useState(() => {
    if (!cacheKey) return null
    try {
      const raw = sessionStorage.getItem(cacheKey)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    const fetchDashboard = () => {
      api
        .get('/dashboard.php')
        .then((res) => {
          if (!ignore) {
            setData(res.data)
            if (cacheKey) {
              try { sessionStorage.setItem(cacheKey, JSON.stringify(res.data)) } catch {}
            }
          }
        })
        .catch((err) => { if (!ignore) setError(err.message) })
    }
    fetchDashboard()
    window.addEventListener('selffin:refresh_data', fetchDashboard)
    return () => {
      ignore = true
      window.removeEventListener('selffin:refresh_data', fetchDashboard)
    }
  }, [cacheKey])

  if (error) {
    return (
      <div className="max-w-container-max mx-auto w-full px-4 sm:px-lg pt-xl">
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-error/30">
          <p className="font-semibold text-error">Could not load your dashboard</p>
          <p className="text-body-sm text-on-surface-variant">{error}</p>
          <button type="button" className="btn-outline mt-3" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="flex flex-col w-full px-4 sm:px-lg">
        <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-2xl pb-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm h-36 animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm h-72 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const catData = data.expense_by_category.slice(0, 6)
  if (data.expense_by_category.length > 6) {
    const rest = data.expense_by_category.slice(6).reduce((s, c) => s + c.value, 0)
    catData.push({ name: 'Other', color: '#9ba2bb', value: rest })
  }
  const totalSpent = catData.reduce((s, c) => s + c.value, 0)
  const spentPctOfIncome = data.month_income > 0 ? Math.round((data.month_expense / data.month_income) * 100) : 0
  const isOverIncome = data.month_income > 0 && data.month_expense > data.month_income
  const isHighSpending = data.month_income > 0 && spentPctOfIncome >= 80
  const overBudgetAlerts = (data.budget_alerts || []).filter((a) => a.spent > a.budget)

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-2xl pb-3xl">

        {/* Overview KPI Row */}
        <section className="flex flex-col gap-lg">
          <div className="flex justify-between items-baseline flex-wrap gap-2">
            <h2 className="font-headline-lg text-on-surface">Overview</h2>
            <div className="text-body-sm font-medium text-on-surface-variant flex items-center gap-1.5 bg-surface-container-lowest px-3 py-1 rounded-lg border border-outline-variant/20 shadow-xs">
              <span className="material-symbols-outlined text-[16px] text-primary">calendar_today</span>
              <span>{formatDate(todayISO())}</span>
              <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-primary/10 text-primary">BS</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
            <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-md transition-transform duration-300 hover:-translate-y-0.5">
              <div className="flex justify-between items-start gap-2">
                <span className="text-body-md text-on-surface-variant font-medium">Total Balance</span>
                <SafeVaultIcon className="w-10 h-10 shrink-0 -mt-1" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-sm text-on-surface-variant font-semibold">NPR</span> {data.total_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px] text-primary">account_balance</span>
                  <span>Across Cash &amp; Bank accounts</span>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-md transition-transform duration-300 hover:-translate-y-0.5">
              <div className="flex justify-between items-start gap-2">
                <span className="text-body-md text-on-surface-variant font-medium">Income This Month</span>
                <IncomeCoinsIcon className="w-10 h-10 shrink-0 -mt-1" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-sm text-on-surface-variant font-semibold">NPR</span> {data.month_income.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-on-surface-variant">
                  {user?.has_fixed_income === 0 ? (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      Variable Inflow (No fixed income)
                    </span>
                  ) : user?.fixed_income > 0 ? (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                      <span className="truncate">Fixed Base: NPR {Number(user.fixed_income).toLocaleString()} {user?.office_name ? `• ${user.office_name}` : ''}</span>
                    </span>
                  ) : (
                    <span>Received so far</span>
                  )}
                </div>
              </div>
            </div>

            <div className={`bg-surface-container-lowest p-lg rounded-xl border shadow-sm flex flex-col gap-md transition-transform duration-300 hover:-translate-y-0.5 ${isOverIncome ? 'border-error/40' : 'border-outline-variant/20'}`}>
              <div className="flex justify-between items-start gap-2">
                <span className="text-body-md text-on-surface-variant font-medium">Spent This Month</span>
                <SpentReceiptIcon className="w-10 h-10 shrink-0 -mt-1" />
              </div>
              <div>
                <div className={`text-2xl sm:text-3xl font-bold tracking-tight leading-tight ${isOverIncome ? 'text-error' : 'text-on-surface'}`}>
                  <span className="text-headline-sm text-on-surface-variant font-semibold">NPR</span> {data.month_expense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className={`flex items-center gap-xs mt-xs text-body-sm ${isOverIncome ? 'text-error font-semibold' : isHighSpending ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-on-surface-variant'}`}>
                  <span>
                    {spentPctOfIncome}% of this month's income
                    {isOverIncome ? ' — Exceeds income!' : ''}
                  </span>
                </div>
              </div>
            </div>

            <Link to="/dashboard/transactions?tab=reports" className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-md transition-transform duration-300 hover:-translate-y-0.5">
              <div className="flex justify-between items-start gap-2">
                <span className="text-body-md text-on-surface-variant font-medium">Net Savings This Month</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 -mt-1">
                  <span className="material-symbols-outlined text-[24px]">savings</span>
                </div>
              </div>
              <div>
                <div className={`text-2xl sm:text-3xl font-bold tracking-tight leading-tight ${(data.month_income - data.month_expense) < 0 ? 'text-error' : 'text-primary'}`}>
                  <span className="text-headline-sm text-on-surface-variant font-semibold">NPR</span> {(data.month_income - data.month_expense).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-primary font-medium">
                  <span>View financial report</span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* Financial Health 3-Column Row */}
        <section className="flex flex-col gap-lg">
          <div className="flex justify-between items-end">
            <h2 className="font-headline-md text-on-surface">Financial Health</h2>
            <Link to="/dashboard/transactions?tab=reports" className="text-body-sm font-medium text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-xs">
              View Detailed Report <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg items-stretch">
            {/* Column 1: Spending by Category */}
            <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm flex flex-col min-h-[300px]">
              <h3 className="font-headline-sm text-on-surface mb-md">Spending by Category</h3>
              <div className="flex-1 flex flex-col items-center justify-center py-sm">
                <DonutChart
                  data={catData}
                  colors={DONUT_COLORS}
                  centerTop={moneyCompact(totalSpent)}
                  centerBottom="Total Spent"
                  emptyTitle="NPR 0.00"
                  emptySubtitle="No spending recorded yet"
                  size={188}
                  strokeWidth={20}
                />
              </div>
              {catData.length > 0 && (
                <div className="grid grid-cols-2 gap-x-md gap-y-xs mt-md pt-sm border-t border-outline-variant/20 text-xs text-on-surface">
                  {catData.slice(0, 4).map((c, i) => (
                    <div key={c.name} className="flex items-center gap-xs min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}></span>
                      <span className="truncate">{c.name} ({Math.round((c.value / totalSpent) * 100)}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Column 2: Income vs Expense */}
            <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm flex flex-col min-h-[300px]">
              <div className="flex items-center justify-between gap-2 mb-md">
                <h3 className="font-headline-sm text-on-surface">Income vs Expense</h3>
                <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    Income
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-500"></span>
                    Expense
                  </span>
                </div>
              </div>
              <div className="flex-1 flex items-center">
                <IncomeExpenseBarChart income={data.month_income} expense={data.month_expense} />
              </div>
            </div>

            {/* Column 3: Add New Transaction CTA */}
            <div
              onClick={() => navigate('/dashboard/transactions', { state: { openAdd: true } })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/dashboard/transactions', { state: { openAdd: true } }) } }}
              className="bg-primary text-on-primary p-xl rounded-xl shadow-md relative overflow-hidden group cursor-pointer flex flex-col justify-center min-h-[240px] lg:min-h-[300px] hover:shadow-lg transition-all"
            >
              <div className="relative z-10 flex flex-col gap-md">
                <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <span className="material-symbols-outlined text-[26px]">add_circle</span>
                </div>
                <div>
                  <h3 className="font-headline-sm font-bold mb-xs">Add New Transaction</h3>
                  <p className="text-body-sm text-white/85 leading-relaxed">
                    Quickly record a new income or expense to keep your dashboard updated.
                  </p>
                </div>
              </div>
              <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500"></div>
              <div className="absolute top-6 right-6 text-white/75 group-hover:text-white group-hover:translate-x-1 transition-all">
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Details: Recent Transactions & Expenditure / Budget Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl">
          <section className={`${(data.budget_alerts.length > 0 || isOverIncome) ? 'lg:col-span-2' : 'lg:col-span-3'} flex flex-col gap-lg`}>
            <div className="flex justify-between items-end">
              <div className="flex items-center gap-2">
                <h2 className="font-headline-md text-on-surface">Recent Transactions</h2>
              </div>
              <Link to="/dashboard/transactions" className="text-body-sm font-medium text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-xs">
                View All <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 shadow-sm overflow-hidden flex flex-col">
              {data.recent.length === 0 ? (
                <div className="p-xl">
                  <EmptyState icon="receipt_long" title="No transactions yet" hint="Record your first income or expense to get started." />
                </div>
              ) : (
                data.recent.map((t, i) => (
                  <div key={t.id} className={`flex items-center justify-between p-md hover:bg-surface-container-low transition-colors group ${i !== data.recent.length - 1 ? 'border-b border-surface-container' : ''}`}>
                    <div className="flex items-center gap-md min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-surface-container-low dark:bg-slate-800/70 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <CategoryIcon name={t.category_name || (t.type === 'income' ? 'Salary' : 'Other')} type={t.type} className="w-8 h-8 shrink-0" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-body-md text-on-surface truncate">{t.description || t.category_name || 'Transaction'}</div>
                        <div className="text-body-sm text-on-surface-variant">
                          {t.category_name || 'Uncategorized'} • {formatDate(t.transaction_date)}
                        </div>
                      </div>
                    </div>
                    <div className={`font-mono-finance text-body-md font-medium shrink-0 ml-sm ${t.type === 'income' ? 'text-primary' : 'text-on-surface'}`}>
                      {t.type === 'income' ? '+' : '-'} {money(t.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {(data.budget_alerts.length > 0 || isOverIncome) && (
            <section className="flex flex-col gap-lg">
              <h2 className="font-headline-md text-on-surface">Spending Alerts</h2>
              <div className="bg-surface-container-lowest p-lg rounded-xl border border-error/25 shadow-sm flex flex-col gap-lg">
                {(isOverIncome || overBudgetAlerts.length > 0) && (
                  <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs font-semibold flex items-start gap-2">
                    <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                    <span>
                      {isOverIncome
                        ? `Expenditure Alert: Monthly spending (${spentPctOfIncome}% of income) exceeds your income.`
                        : `Expenditure Alert: ${overBudgetAlerts.length} ${overBudgetAlerts.length === 1 ? 'category has' : 'categories have'} exceeded budget limit.`}
                    </span>
                  </div>
                )}

                {data.budget_alerts.map((a, i) => {
                  const pct = Math.round((a.spent / a.budget) * 100)
                  const isOver = a.spent > a.budget
                  return (
                    <div key={a.name} className="flex flex-col gap-sm">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-xs min-w-0">
                          <span className={`material-symbols-outlined text-[20px] ${isOver ? 'text-error' : 'text-amber-600 dark:text-amber-400'}`}>warning</span>
                          <span className="font-headline-sm text-on-surface truncate">{a.name}</span>
                        </div>
                        {isOver ? (
                          <span className="text-label-md px-2 py-0.5 rounded-md bg-error/15 text-error border border-error/30 font-bold shrink-0">{pct}% Over Limit</span>
                        ) : (
                          <span className="text-label-md px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-semibold shrink-0">{pct}% Warning</span>
                        )}
                      </div>
                      <div className={`flex justify-between text-body-sm font-mono-finance ${isOver ? 'text-error font-semibold' : 'text-on-surface-variant'}`}>
                        <span>{money(a.spent)}</span>
                        <span className="text-on-surface-variant">{money(a.budget)}</span>
                      </div>
                      <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isOver ? 'bg-error' : 'bg-[#f97316]'}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                      {i < data.budget_alerts.length - 1 && <div className="h-[1px] w-full bg-surface-container mt-1"></div>}
                    </div>
                  )
                })}

                <Link to="/dashboard/budgets" className="w-full py-2 px-4 rounded-lg border border-outline text-on-surface-variant hover:bg-surface-container-low hover:text-primary hover:border-primary transition-all font-medium text-body-sm mt-xs text-center">
                  View Budgets
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
