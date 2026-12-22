import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { usePageTitle } from '../hooks/ui'
import { money, moneyCompact, dateShort, todayISO } from '../lib/format'
import { formatDate } from '../lib/nepaliDate'
import { generateCashFlowForecast } from '../lib/forecast'
import { Spinner } from '../components/ui/Feedback'
import { EmptyState } from '../components/ui/EmptyState'
import ErrorBoundary from '../components/ErrorBoundary'

const DONUT_COLORS = ['#006c49', '#10b981', '#4edea3', '#9ba2bb']

export default function Dashboard() {
  usePageTitle('Dashboard')
  const { user } = useAuth()
  const { dateMode } = usePreferences()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    const fetchDashboard = () => {
      api
        .get('/dashboard.php')
        .then((res) => { if (!ignore) setData(res.data) })
        .catch((err) => { if (!ignore) setError(err.message) })
    }
    fetchDashboard()
    window.addEventListener('selffin:refresh_data', fetchDashboard)
    return () => {
      ignore = true
      window.removeEventListener('selffin:refresh_data', fetchDashboard)
    }
  }, [])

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
  if (!data) return <Spinner label="Loading your finances…" />

  const catData = data.expense_by_category.slice(0, 6)
  if (data.expense_by_category.length > 6) {
    const rest = data.expense_by_category.slice(6).reduce((s, c) => s + c.value, 0)
    catData.push({ name: 'Other', color: '#9ba2bb', value: rest })
  }
  const totalSpent = catData.reduce((s, c) => s + c.value, 0)
  const forecast = data?.monthly_trend?.length >= 2 ? generateCashFlowForecast(data.monthly_trend) : null

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-2xl pb-3xl">
        
        <section className="flex flex-col gap-lg">
          <div className="flex justify-between items-baseline flex-wrap gap-2">
            <h2 className="font-headline-lg text-on-surface">Overview</h2>
            <div className="text-body-sm font-medium text-on-surface-variant flex items-center gap-1.5 bg-surface-container-lowest px-3 py-1 rounded-lg border border-outline-variant/20 shadow-xs">
              <span className="material-symbols-outlined text-[16px] text-primary">calendar_today</span>
              <span>{formatDate(todayISO(), dateMode)}</span>
              <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-primary/10 text-primary">{dateMode}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
            
            <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col gap-md relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
              <div className="flex justify-between items-start">
                <span className="text-body-md text-on-surface-variant font-medium">Total Balance</span>
                <span className="material-symbols-outlined text-primary bg-primary/10 p-xs rounded-full">account_balance_wallet</span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl xl:text-4xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-md text-on-surface-variant">NPR</span> {data.total_balance.toLocaleString(undefined, {minimumFractionDigits: 2})}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-primary">
                  <span className="material-symbols-outlined text-[16px]">trending_up</span>
                  <span>Net Worth: {money(data.net_worth ?? data.total_balance)}</span>
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-16 -mb-16"></div>
            </div>

            <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col gap-md relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
              <div className="flex justify-between items-start">
                <span className="text-body-md text-on-surface-variant font-medium">Income This Month</span>
                <span className="material-symbols-outlined text-primary-container bg-primary-container/10 p-xs rounded-full">arrow_downward</span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl xl:text-4xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-md text-on-surface-variant">NPR</span> {data.month_income.toLocaleString(undefined, {minimumFractionDigits: 2})}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-on-surface-variant">
                  {user?.has_fixed_income === 0 ? (
                    <span className="flex items-center gap-1.5 text-body-xs font-medium text-blue-600 dark:text-blue-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      Variable Inflow (No fixed income)
                    </span>
                  ) : user?.fixed_income > 0 ? (
                    <span className="flex items-center gap-1.5 text-body-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Fixed Base: NPR {Number(user.fixed_income).toLocaleString()} {user?.office_name ? `• ${user.office_name}` : ''}
                    </span>
                  ) : (
                    <span>Received so far</span>
                  )}
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-primary-container/5 rounded-full blur-2xl -mr-16 -mb-16"></div>
            </div>

            <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col gap-md relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
              <div className="flex justify-between items-start">
                <span className="text-body-md text-on-surface-variant font-medium">Spent This Month</span>
                <span className="material-symbols-outlined text-error bg-error/10 p-xs rounded-full">arrow_upward</span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl xl:text-4xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-md text-on-surface-variant">NPR</span> {data.month_expense.toLocaleString(undefined, {minimumFractionDigits: 2})}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-error">
                  {data.month_income > 0 && (
                     <span>{Math.round((data.month_expense / data.month_income) * 100)}% of this month's income</span>
                  )}
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-error/5 rounded-full blur-2xl -mr-16 -mb-16"></div>
            </div>

            <Link to="/dashboard/financial-guidance?tab=liabilities" className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col gap-md relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
              <div className="flex justify-between items-start">
                <span className="text-body-md text-on-surface-variant font-medium">Total Liabilities</span>
                <span className="material-symbols-outlined text-amber-600 bg-amber-500/10 p-xs rounded-full">credit_score</span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl xl:text-4xl font-bold text-on-surface tracking-tight leading-tight">
                  <span className="text-headline-md text-on-surface-variant">NPR</span> {(data.total_liabilities ?? 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                </div>
                <div className="flex items-center gap-xs mt-xs text-body-sm text-primary">
                  <span>Manage loans &amp; EMIs</span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl -mr-16 -mb-16"></div>
            </Link>

          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            <section className="flex flex-col gap-lg">
              <div className="flex justify-between items-end">
                <h2 className="font-headline-md text-on-surface">Financial Health</h2>
                <Link to="/dashboard/transactions?tab=reports" className="text-body-sm font-medium text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-xs">
                  View Detailed Report <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg md:h-[340px]">
                
                <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col min-h-[300px] md:min-h-0 md:h-full relative">
                  <h3 className="font-headline-sm text-on-surface mb-md">Spending by Category</h3>
                  <div className="flex-grow flex items-center justify-center relative min-h-[200px]">
                    {catData.length === 0 ? (
                       <EmptyState icon="donut_small" title="No expenses" />
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart accessibilityLayer>
                            <Pie
                              data={catData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="75%"
                              outerRadius="95%"
                              paddingAngle={2}
                              strokeWidth={0}
                            >
                              {catData.map((c, i) => (
                                <Cell key={c.name} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v) => money(v)} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="font-headline-md text-on-surface">{moneyCompact(totalSpent)}</span>
                          <span className="text-label-md text-on-surface-variant">Total Spent</span>
                        </div>
                      </>
                    )}
                  </div>
                  {catData.length > 0 && (
                    <div className="grid grid-cols-2 gap-y-sm mt-4 text-body-sm text-on-surface">
                      {catData.slice(0,4).map((c, i) => (
                        <div key={c.name} className="flex items-center gap-xs">
                          <span className="w-3 h-3 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}></span> 
                          <span className="truncate">{c.name} ({Math.round((c.value / totalSpent) * 100)}%)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col min-h-[300px] md:min-h-0 md:h-full relative">
                  <h3 className="font-headline-sm text-on-surface mb-md">Income vs Expense</h3>
                  <div className="flex-grow pt-4 min-h-[200px] md:h-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.monthly_trend} barGap={2}>
                          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{fontSize: 12, fill: '#6c7a71'}} />
                          <YAxis hide />
                          <Tooltip formatter={(v) => money(v)} cursor={{ fill: 'rgba(0,108,73,0.05)' }} />
                          <Bar dataKey="income" name="Income" fill="#006c49" radius={[2, 2, 0, 0]} maxBarSize={30} />
                          <Bar dataKey="expense" name="Expense" fill="#ba1a1a" radius={[2, 2, 0, 0]} maxBarSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-md mt-4 text-label-md text-on-surface">
                    <div className="flex items-center gap-xs"><span className="w-2 h-2 rounded-full bg-primary"></span> Income</div>
                    <div className="flex items-center gap-xs"><span className="w-2 h-2 rounded-full bg-error"></span> Expense</div>
                  </div>
                </div>

              </div>

              {/* Feature 8: Cash Flow Trendline & Linear Regression Projection */}
              {forecast && (
                <div className="bg-surface-container-lowest p-lg rounded-2xl shadow-sm border border-outline-variant/30 flex flex-col gap-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[22px]">trending_up</span>
                      <h3 className="font-headline-sm text-on-surface">Cash Flow Projection &amp; Trendline</h3>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                        Linear Regression
                      </span>
                    </div>
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-bold self-start sm:self-auto ${
                        forecast.projectedSavings >= 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                      }`}
                    >
                      {forecast.trendStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-md pt-xs">
                    <div className="p-md rounded-xl bg-surface-container-low border border-outline-variant/15 flex flex-col">
                      <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                        {forecast.nextMonthName} Inflow
                      </span>
                      <span className="font-headline-md font-bold text-primary mt-1">
                        NPR {forecast.projectedIncome.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-on-surface-variant mt-0.5">Projected revenue baseline</span>
                    </div>

                    <div className="p-md rounded-xl bg-surface-container-low border border-outline-variant/15 flex flex-col">
                      <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                        {forecast.nextMonthName} Outflow
                      </span>
                      <span className="font-headline-md font-bold text-error mt-1">
                        NPR {forecast.projectedExpense.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-on-surface-variant mt-0.5">Projected burn rate</span>
                    </div>

                    <div className="p-md rounded-xl bg-surface-container-low border border-outline-variant/15 flex flex-col">
                      <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                        Projected Net Surplus
                      </span>
                      <span
                        className={`font-headline-md font-bold mt-1 ${
                          forecast.projectedSavings >= 0 ? 'text-primary' : 'text-error'
                        }`}
                      >
                        {forecast.projectedSavings >= 0 ? '+' : ''}NPR {forecast.projectedSavings.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-on-surface-variant mt-0.5">Estimated month-end savings</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-md rounded-xl bg-primary/5 border border-primary/10 mt-xs">
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">lightbulb</span>
                      <p className="text-body-sm text-on-surface leading-relaxed">
                        {forecast.recommendation}
                      </p>
                    </div>
                    <Link
                      to="/dashboard/financial-guidance?tab=goals"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold shrink-0 hover:bg-primary/90 transition-colors shadow-sm self-start sm:self-center"
                    >
                      <span>Goal Tracker</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-lg">
              <div className="flex justify-between items-end">
                <div className="flex items-center gap-2">
                  <h2 className="font-headline-md text-on-surface">Recent Transactions</h2>
                  <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-primary/10 text-primary">({dateMode})</span>
                </div>
                <Link to="/dashboard/transactions" className="text-body-sm font-medium text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-xs">
                  View All <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </Link>
              </div>
              <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
                 {data.recent.length === 0 ? (
                  <div className="p-xl">
                    <EmptyState icon="receipt_long" title="No transactions yet" hint="Record your first income or expense to get started." />
                  </div>
                ) : (
                  data.recent.map((t, i) => (
                    <div key={t.id} className={`flex items-center justify-between p-md hover:bg-surface-container-low transition-colors group cursor-pointer ${i !== data.recent.length - 1 ? 'border-b border-surface-container' : ''}`}>
                      <div className="flex items-center gap-md">
                        <div className={`w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors ${t.type === 'income' ? 'group-hover:bg-primary/10 group-hover:text-primary' : 'group-hover:bg-error/10 group-hover:text-error'}`}>
                          <span className="material-symbols-outlined">{t.type === 'income' ? 'payments' : 'shopping_cart'}</span>
                        </div>
                        <div>
                          <div className="font-medium text-body-md text-on-surface">{t.description || t.category_name || 'Transaction'}</div>
                          <div className="text-body-sm text-on-surface-variant">
                            {t.category_name || 'Uncategorized'} • {formatDate(t.transaction_date, dateMode)}
                          </div>
                        </div>
                      </div>
                      <div className={`font-mono-finance text-body-md font-medium ${t.type === 'income' ? 'text-primary' : 'text-on-surface'}`}>
                        {t.type === 'income' ? '+' : '-'} {money(t.amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-2xl">
            {data.budget_alerts.length > 0 && (
              <section className="flex flex-col gap-lg">
                <h2 className="font-headline-md text-on-surface">Budget Alerts</h2>
                <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm flex flex-col gap-lg">
                  {data.budget_alerts.map((a, i) => {
                    const pct = Math.round((a.spent / a.budget) * 100)
                    const isOver = a.spent > a.budget
                    return (
                      <div key={a.name} className="flex flex-col gap-sm">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-xs">
                            <span className="material-symbols-outlined text-on-surface-variant text-[20px]">warning</span>
                            <span className="font-headline-sm text-on-surface">{a.name}</span>
                          </div>
                          {isOver ? (
                            <span className="text-label-md px-2 py-1 rounded-sm bg-error/10 text-error border border-error/20">{pct}% Over</span>
                          ) : (
                            <span className="text-label-md px-2 py-1 rounded-sm bg-[#fff7ed] text-[#c2410c] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 border border-[#ffedd5]">{pct}% Warning</span>
                          )}
                        </div>
                        <div className={`flex justify-between text-body-sm font-mono-finance ${isOver ? 'text-error' : 'text-on-surface-variant'}`}>
                          <span>{money(a.spent)}</span>
                          <span className="text-on-surface-variant">{money(a.budget)}</span>
                        </div>
                        <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full relative ${isOver ? 'bg-error' : 'bg-[#f97316]'}`} 
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          >
                            {!isOver && (
                              <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] -translate-x-full" style={{backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)'}}></div>
                            )}
                          </div>
                        </div>
                        {i < data.budget_alerts.length - 1 && <div className="h-[1px] w-full bg-surface-container mt-2"></div>}
                      </div>
                    )
                  })}
                  <Link to="/dashboard/budgets" className="w-full py-2 px-4 rounded-lg border border-outline text-on-surface-variant hover:bg-surface-container-low hover:text-primary hover:border-primary transition-all font-medium text-body-sm mt-xs text-center">
                    Adjust Budgets
                  </Link>
                </div>
              </section>
            )}

            <section className="flex flex-col gap-lg">
              <div onClick={() => navigate('/dashboard/transactions', { state: { openAdd: true } })} className="bg-primary text-on-primary p-lg rounded-xl shadow-md relative overflow-hidden group cursor-pointer">
                <div className="relative z-10 flex flex-col gap-md">
                  <span className="material-symbols-outlined text-[32px] bg-white/20 w-12 h-12 flex items-center justify-center rounded-full backdrop-blur-sm">add_circle</span>
                  <div>
                    <h3 className="font-headline-sm mb-xs">Add New Transaction</h3>
                    <p className="text-body-sm text-white/80">Quickly record a new income or expense to keep your dashboard updated.</p>
                  </div>
                </div>
                <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500"></div>
                <div className="absolute top-4 right-4 text-white/50 group-hover:text-white transition-colors">
                  <span className="material-symbols-outlined">arrow_forward</span>
                </div>
              </div>
            </section>

            {/* Feature 3: Savings Goals Tracker Quick Access */}
            <section className="flex flex-col gap-lg">
              <Link
                to="/dashboard/financial-guidance?tab=goals"
                className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant/30 flex flex-col gap-md hover:-translate-y-0.5 transition-transform duration-200 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">flag</span>
                    <span className="font-headline-sm text-body-md font-bold text-on-surface">Savings Goal Tracker</span>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">
                    arrow_forward
                  </span>
                </div>
                <p className="text-body-xs text-on-surface-variant leading-relaxed">
                  Map your purchase targets (Laptop, Bike, Emergency fund) against your monthly savings rate with zero interest debt.
                </p>
                <div className="flex items-center gap-1 text-xs font-semibold text-primary">
                  <span>Calculate Goal Timelines</span>
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </div>
              </Link>
            </section>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  )
}
