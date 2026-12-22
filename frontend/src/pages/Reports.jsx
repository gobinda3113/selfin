import { useEffect, useMemo, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { money, moneyCompact, percent, todayISO, monthStartISO, addDays } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { exportTransactionsPDF } from '../lib/pdfExport'
import { formatDate, bsMonthStartISO, bsYearStartISO, adToBs } from '../lib/nepaliDate'
import { Spinner } from '../components/ui/Feedback'
import { EmptyState } from '../components/ui/EmptyState'

const EXPENSE_COLORS = ['#b90538', '#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#fecdd3']
const INCOME_COLORS = ['#006c49', '#059669', '#10b981', '#34d399', '#0d9488', '#14b8a6']

function yearStartISO() {
  return `${new Date().getFullYear()}-01-01`
}

function getCategoryIcon(name, isIncome) {
  if (isIncome) {
    const n = (name || '').toLowerCase()
    if (n.includes('salary') || n.includes('wage') || n.includes('office')) return 'work'
    if (n.includes('freelance') || n.includes('project') || n.includes('design')) return 'laptop_mac'
    if (n.includes('tuition') || n.includes('teach') || n.includes('class')) return 'school'
    if (n.includes('gift') || n.includes('bonus')) return 'redeem'
    if (n.includes('invest') || n.includes('dividend') || n.includes('interest')) return 'trending_up'
    return 'payments'
  }
  return 'category'
}

export default function Reports({ embedded = false } = {}) {
  usePageTitle(embedded ? undefined : 'Reports')
  const { user } = useAuth()
  const { dateMode } = usePreferences()
  const [range, setRange] = useState(() => ({
    from: dateMode === 'BS' ? bsMonthStartISO() : monthStartISO(),
    to: todayISO(),
  }))
  const [preset, setPreset] = useState('month')
  const [viewType, setViewType] = useState('expense')
  const [txns, setTxns] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    setTxns(null)
    const params = new URLSearchParams({ from: range.from, to: range.to })
    api.get(`/transactions.php?${params}`)
      .then((res) => { if (!ignore) setTxns(res.data.transactions) })
      .catch((err) => { if (!ignore) setError(err.message) })
    return () => { ignore = true }
  }, [range])

  const stats = useMemo(() => {
    const list = txns || []
    const income = list.filter((t) => t.type === 'income')
    const expenses = list.filter((t) => t.type === 'expense')

    // Current month auto-salary calculation:
    // Only apply if the selected date range includes the current month!
    const currentYm = todayISO().slice(0, 7)
    const curMonthStart = dateMode === 'BS' ? bsMonthStartISO() : monthStartISO()
    const isCurrentMonthIncluded = range.from <= todayISO() && range.to >= curMonthStart
    const hasManualSalaryThisMonth = income.some(
      (t) => t.transaction_date?.startsWith(currentYm) && /salary/i.test(`${t.description || ''} ${t.category_name || ''}`)
    )
    const profileSalary = user?.has_fixed_income !== 0 ? (parseFloat(user?.fixed_income) || 0) : 0
    const autoSalary = (isCurrentMonthIncluded && !hasManualSalaryThisMonth && profileSalary > 0) ? profileSalary : 0

    const totalIncome = income.reduce((s, t) => s + t.amount, 0) + autoSalary
    const totalExpense = expenses.reduce((s, t) => s + t.amount, 0)

    // Expense breakdown
    const byExpenseCat = {}
    expenses.forEach((t) => {
      const key = t.category_name || 'Uncategorized'
      byExpenseCat[key] = (byExpenseCat[key] || 0) + t.amount
    })
    let expensePie = Object.entries(byExpenseCat)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
    if (expensePie.length > 5) {
      const rest = expensePie.slice(5).reduce((s, c) => s + c.value, 0)
      expensePie = [...expensePie.slice(0, 5), { name: 'Other Expenses', value: rest }]
    }

    // Income breakdown
    const byIncomeCat = {}
    if (autoSalary > 0) {
      const salaryLabel = user?.office_name ? `${user.office_name} Salary` : 'Monthly Salary'
      byIncomeCat[salaryLabel] = autoSalary
    }
    income.forEach((t) => {
      const key = t.category_name || (t.description ? t.description : 'Salary & Other')
      byIncomeCat[key] = (byIncomeCat[key] || 0) + t.amount
    })
    let incomePie = Object.entries(byIncomeCat)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
    if (incomePie.length > 5) {
      const rest = incomePie.slice(5).reduce((s, c) => s + c.value, 0)
      incomePie = [...incomePie.slice(0, 5), { name: 'Other Inflows', value: rest }]
    }

    const incomeCount = income.length + (autoSalary > 0 ? 1 : 0)

    return {
      totalIncome,
      totalExpense,
      net: totalIncome - totalExpense,
      pie: expensePie,
      incomePie,
      incomeCount,
      expenseCount: expenses.length,
      autoSalary,
    }
  }, [txns, user?.fixed_income, user?.has_fixed_income, user?.office_name, range, dateMode])

  const applyPreset = (key, currentMode = dateMode) => {
    setPreset(key)
    const today = todayISO()
    if (key === 'month') {
      const from = currentMode === 'BS' ? bsMonthStartISO(today) : monthStartISO()
      setRange({ from, to: today })
    }
    else if (key === '30d') setRange({ from: addDays(today, -29), to: today })
    else if (key === 'ytd') {
      const from = currentMode === 'BS' ? bsYearStartISO(today) : yearStartISO()
      setRange({ from, to: today })
    }
    else if (key === 'custom') setRange((r) => ({ ...r }))
  }

  useEffect(() => {
    if (preset === 'month') {
      const today = todayISO()
      setRange({ from: dateMode === 'BS' ? bsMonthStartISO(today) : monthStartISO(), to: today })
    } else if (preset === 'ytd') {
      const today = todayISO()
      setRange({ from: dateMode === 'BS' ? bsYearStartISO(today) : yearStartISO(), to: today })
    }
  }, [dateMode])

  const exportCsv = () => {
    window.open(`/api/transactions.php?action=export&from=${range.from}&to=${range.to}`, '_blank')
  }

  const bsCurrent = adToBs(todayISO())
  const presets = [
    { key: 'month', label: dateMode === 'BS' ? `This Month (${bsCurrent?.monthName || 'BS'})` : 'This Month' },
    { key: '30d', label: 'Last 30 Days' },
    { key: 'ytd', label: dateMode === 'BS' ? `This Year (${bsCurrent?.year || 'BS'})` : 'YTD' },
    { key: 'custom', label: 'Custom' },
  ]

  const exportPdf = () => {
    if ((!txns || txns.length === 0) && stats.autoSalary === 0) return
    const exportList = [...(txns || [])]
    if (stats.autoSalary > 0) {
      const currentYm = todayISO().slice(0, 7)
      exportList.unshift({
        id: 'salary-auto',
        type: 'income',
        amount: stats.autoSalary,
        category_name: 'Salary',
        account_name: 'Cash / Bank',
        description: user?.office_name ? `${user.office_name} Salary` : 'Monthly Salary',
        transaction_date: `${currentYm}-01`,
      })
    }
    exportTransactionsPDF({
      title: 'Financial Analysis & Spend Report',
      period: `${formatDate(range.from, dateMode)} to ${formatDate(range.to, dateMode)} (${preset.toUpperCase()})`,
      transactions: exportList,
      summary: { income: stats.totalIncome, expense: stats.totalExpense },
      userName: user?.name || user?.email || 'SelfFin Account Holder',
      officeName: user?.office_name || '',
      dateMode,
    })
  }

  const isIncome = viewType === 'income'
  const activePie = isIncome ? stats.incomePie : stats.pie
  const activeTotal = isIncome ? stats.totalIncome : stats.totalExpense
  const activeColors = isIncome ? INCOME_COLORS : EXPENSE_COLORS
  const hasExportableData = Boolean(txns && (txns.length > 0 || stats.autoSalary > 0))

  const content = (
    <div className="flex flex-col gap-2xl">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-lg">
          <div className="flex flex-col gap-xs">
            {!embedded && (
              <>
                <h1 className="font-display-lg text-on-surface m-0 p-0">Reports</h1>
                <p className="font-body-lg text-on-surface-variant m-0 p-0">Analyze your financial flow, salary inflows, and categorized spending.</p>
              </>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-body-sm text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary">date_range</span>
                Active Period:
                <strong className="text-on-surface font-semibold">
                  {formatDate(range.from, dateMode)} – {formatDate(range.to, dateMode)}
                </strong>
                <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-primary/10 text-primary">({dateMode})</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-md flex-wrap">
            <button
              type="button"
              onClick={exportPdf}
              disabled={!hasExportableData}
              className="h-10 px-md flex items-center gap-sm bg-surface-container-lowest border border-outline-variant/30 text-body-sm font-semibold rounded-xl text-on-surface hover:bg-surface-container-high transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              title="Download official PDF report"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">picture_as_pdf</span>
              Export PDF
            </button>
            <div className="flex flex-wrap items-center gap-sm bg-surface-container rounded-xl p-xs">
              {presets.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={preset === p.key}
                  className={`px-md py-sm rounded-lg font-label-md text-label-md transition-colors cursor-pointer flex items-center gap-xs ${
                    preset === p.key ? 'bg-surface-container-lowest text-on-surface shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                  onClick={() => applyPreset(p.key)}
                >
                  {p.key === 'custom' && <span className="material-symbols-outlined text-[16px]">calendar_month</span>}
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="bg-surface-container rounded-xl p-lg shadow-sm flex flex-wrap items-end gap-4">
            <div>
              <div className="flex justify-between items-center mb-xs">
                <label htmlFor="r-from" className="block font-label-md text-on-surface-variant">From</label>
                {dateMode === 'BS' && range.from && (
                  <span className="text-[11px] font-bold text-primary ml-3">{formatDate(range.from, 'BS')}</span>
                )}
              </div>
              <input id="r-from" type="date" className="h-10 px-md bg-surface rounded shadow-[inset_0_0_0_1px_#CBD5E1]" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
            </div>
            <div>
              <div className="flex justify-between items-center mb-xs">
                <label htmlFor="r-to" className="block font-label-md text-on-surface-variant">To</label>
                {dateMode === 'BS' && range.to && (
                  <span className="text-[11px] font-bold text-primary ml-3">{formatDate(range.to, 'BS')}</span>
                )}
              </div>
              <input id="r-to" type="date" className="h-10 px-md bg-surface rounded shadow-[inset_0_0_0_1px_#CBD5E1]" min={range.from} value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
            </div>
          </div>
        )}

        {error && (
          <div className="bg-error/10 text-on-error-container p-lg rounded-xl">
            <p className="font-semibold">Could not load the report</p>
            <p className="text-body-sm">{error}</p>
          </div>
        )}

        {txns === null && !error ? (
          <div className="py-xl"><Spinner label="Crunching your numbers…" /></div>
        ) : (
          <>
            {/* High-level Totals with Interactive Clickable Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
              {/* Total Income Card */}
              <button
                type="button"
                onClick={() => setViewType('income')}
                className={`bg-surface-container-lowest rounded-xl p-lg shadow-sm flex flex-col gap-md relative overflow-hidden text-left transition-all cursor-pointer border ${
                  viewType === 'income'
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20'
                    : 'border-transparent hover:border-outline-variant/50 hover:shadow-md'
                }`}
                title="Click to view income breakdown"
              >
                <div className="absolute -right-xl -top-xl w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>
                <div className="flex justify-between items-center z-10">
                  <div className="flex items-center gap-xs">
                    <span className="font-label-md text-on-surface-variant uppercase tracking-wider">Total Income</span>
                    {viewType === 'income' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                        ACTIVE VIEW
                      </span>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400 bg-emerald-100/50 dark:bg-emerald-900/30 p-1.5 rounded-full">arrow_upward</span>
                </div>
                <div className="flex flex-col gap-xs z-10">
                  <span className="font-headline-lg font-mono-finance text-emerald-700 dark:text-emerald-300">{money(stats.totalIncome)}</span>
                  <span className="font-body-xs text-on-surface-variant flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {stats.incomeCount} stream{stats.incomeCount === 1 ? '' : 's'} recorded • Click to inspect
                  </span>
                </div>
              </button>

              {/* Total Expense Card */}
              <button
                type="button"
                onClick={() => setViewType('expense')}
                className={`bg-surface-container-lowest rounded-xl p-lg shadow-sm flex flex-col gap-md relative overflow-hidden text-left transition-all cursor-pointer border ${
                  viewType === 'expense'
                    ? 'border-primary ring-2 ring-primary/30 bg-primary-container/10'
                    : 'border-transparent hover:border-outline-variant/50 hover:shadow-md'
                }`}
                title="Click to view expense breakdown"
              >
                <div className="absolute -right-xl -top-xl w-32 h-32 bg-secondary-container/10 rounded-full blur-2xl"></div>
                <div className="flex justify-between items-center z-10">
                  <div className="flex items-center gap-xs">
                    <span className="font-label-md text-on-surface-variant uppercase tracking-wider">Total Expense</span>
                    {viewType === 'expense' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300">
                        ACTIVE VIEW
                      </span>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-secondary-container bg-secondary-container/10 p-1.5 rounded-full">arrow_downward</span>
                </div>
                <div className="flex flex-col gap-xs z-10">
                  <span className="font-headline-lg font-mono-finance text-on-surface">{money(stats.totalExpense)}</span>
                  <span className="font-body-xs text-on-surface-variant flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    {stats.expenseCount} categorized spend{stats.expenseCount === 1 ? '' : 's'} • Click to inspect
                  </span>
                </div>
              </button>

              {/* Net Savings Card */}
              <div className="bg-primary rounded-xl p-lg shadow-md flex flex-col gap-md relative overflow-hidden group text-on-primary">
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent z-0"></div>
                <div className="absolute -left-xl -bottom-xl w-40 h-40 bg-primary-fixed/20 rounded-full blur-2xl group-hover:bg-primary-fixed/30 transition-all z-0"></div>
                <div className="flex justify-between items-center z-10">
                  <span className="font-label-md uppercase tracking-wider opacity-90">Net Savings</span>
                  <span className="material-symbols-outlined bg-white/10 p-1.5 rounded-full">account_balance_wallet</span>
                </div>
                <div className="flex flex-col gap-xs z-10">
                  <span className="font-headline-lg font-mono-finance">{money(stats.net)}</span>
                  <span className="font-body-sm opacity-90 flex items-center gap-xs">
                    {stats.totalIncome > 0 ? (
                      `${percent(stats.net, stats.totalIncome)}% savings rate (${stats.net >= 0 ? 'Surplus' : 'Deficit'})`
                    ) : (
                      'No income recorded in this range'
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* View Switcher Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-md pt-xs">
              <div className="inline-flex p-1 bg-surface-container rounded-xl border border-outline-variant/30">
                <button
                  type="button"
                  onClick={() => setViewType('expense')}
                  className={`px-lg py-sm rounded-lg font-label-md transition-all flex items-center gap-xs cursor-pointer ${
                    viewType === 'expense'
                      ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">payments</span>
                  Expense Breakdown ({stats.pie.length})
                </button>
                <button
                  type="button"
                  onClick={() => setViewType('income')}
                  className={`px-lg py-sm rounded-lg font-label-md transition-all flex items-center gap-xs cursor-pointer ${
                    viewType === 'income'
                      ? 'bg-surface-container-lowest text-emerald-600 dark:text-emerald-400 shadow-sm font-bold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                  Income Breakdown ({stats.incomePie.length})
                </button>
              </div>

              <span className="text-body-sm text-on-surface-variant font-medium">
                {isIncome
                  ? `Showing ${stats.incomeCount} income stream${stats.incomeCount === 1 ? '' : 's'} (including monthly salary)`
                  : `Showing ${stats.expenseCount} categorized expense${stats.expenseCount === 1 ? '' : 's'}`}
              </span>
            </div>

            {/* Main Content Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
              {/* Chart Area */}
              <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-lg shadow-sm flex flex-col gap-lg h-full min-h-[400px]">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-xs">
                    <span className={`material-symbols-outlined text-[20px] ${isIncome ? 'text-emerald-600' : 'text-primary'}`}>
                      {isIncome ? 'pie_chart' : 'donut_small'}
                    </span>
                    <h2 className="font-headline-sm text-on-surface m-0">
                      {isIncome ? 'Income Breakdown' : 'Expense Breakdown'}
                    </h2>
                  </div>
                  <span className={`text-label-sm font-bold px-2 py-0.5 rounded-full ${isIncome ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-surface-container text-on-surface-variant'}`}>
                    {activePie.length} {activePie.length === 1 ? 'category' : 'categories'}
                  </span>
                </div>
                
                {activePie.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <EmptyState
                      icon={isIncome ? 'account_balance_wallet' : 'donut_small'}
                      title={isIncome ? 'No income in this period' : 'No expenses in this period'}
                      hint={isIncome ? 'Check your date range or log income.' : 'Try a wider date range.'}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex-1 flex items-center justify-center relative min-h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={activePie}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="65%"
                            outerRadius="90%"
                            paddingAngle={2}
                            strokeWidth={0}
                          >
                            {activePie.map((c, i) => (
                              <Cell key={c.name} fill={activeColors[i % activeColors.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v) => money(v)} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="font-body-sm text-on-surface-variant">
                          {isIncome ? 'Total Inflow' : 'Total Spent'}
                        </span>
                        <span className={`font-headline-md font-mono-finance ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-on-surface'}`}>
                          {moneyCompact(activeTotal)}
                        </span>
                      </div>
                    </div>
                    {/* Legend */}
                    <div className="grid grid-cols-2 gap-sm mt-auto">
                      {activePie.map((c, i) => (
                        <div key={c.name} className="flex items-center gap-xs">
                          <div
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ background: activeColors[i % activeColors.length] }}
                          ></div>
                          <span className="font-body-sm text-on-surface-variant truncate" title={c.name}>
                            {c.name} ({percent(c.value, activeTotal)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Data Table */}
              <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-lg shadow-sm flex flex-col gap-lg">
                <div className="flex justify-between items-center">
                  <h2 className="font-headline-sm text-on-surface m-0">
                    {isIncome ? 'Income Sources & Streams' : 'Top Spending Categories'}
                  </h2>
                  <button 
                    className="px-md py-sm rounded-xl bg-surface-container text-on-surface font-label-md hover:bg-surface-container-high transition-colors flex items-center gap-xs cursor-pointer disabled:opacity-50"
                    onClick={exportCsv} 
                    disabled={!hasExportableData}
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span> Export CSV
                  </button>
                </div>
                
                {activePie.length === 0 ? (
                  <div className="py-xl">
                    <EmptyState
                      icon={isIncome ? 'account_balance_wallet' : 'leaderboard'}
                      title={isIncome ? 'Nothing to rank yet' : 'Nothing to rank yet'}
                      hint={isIncome ? 'Add income or select a period covering your salary.' : 'Add expenses in this period to see top categories.'}
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[500px] flex flex-col gap-sm">
                      {/* Header Row */}
                      <div className="grid grid-cols-12 gap-md px-md py-xs font-label-md text-on-surface-variant uppercase tracking-wider border-b border-surface-container pb-sm">
                        <div className="col-span-5">{isIncome ? 'Income Source / Category' : 'Category'}</div>
                        <div className="col-span-4 text-right">Amount</div>
                        <div className="col-span-3 text-right">% of Total</div>
                      </div>
                      
                      {/* Data Rows */}
                      <div className="group flex flex-col gap-xs pt-xs">
                        {activePie.map((c, i) => {
                          const iconName = getCategoryIcon(c.name, isIncome)
                          const color = activeColors[i % activeColors.length]
                          return (
                            <div
                              key={c.name}
                              className="grid grid-cols-12 gap-md items-center px-md py-sm rounded-lg hover:bg-surface-container-low transition-colors"
                            >
                              <div className="col-span-5 flex items-center gap-md">
                                <div
                                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                                  style={{ background: `${color}1a`, color }}
                                >
                                  <span className="material-symbols-outlined text-[18px]">{iconName}</span>
                                </div>
                                <span className="font-body-md text-on-surface font-medium truncate" title={c.name}>
                                  {c.name}
                                </span>
                              </div>
                              <div className={`col-span-4 text-right font-mono-finance font-medium ${isIncome ? 'text-emerald-700 dark:text-emerald-300' : 'text-on-surface'}`}>
                                {money(c.value)}
                              </div>
                              <div className="col-span-3 flex items-center justify-end gap-sm">
                                <div className="w-16 h-1.5 rounded-full bg-surface-container overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${percent(c.value, activeTotal)}%`,
                                      background: color,
                                    }}
                                  ></div>
                                </div>
                                <span className="font-body-sm text-on-surface-variant w-10 text-right">
                                  {percent(c.value, activeTotal)}%
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
    </div>
  )

  if (embedded) return content

  return (
    <div className="flex flex-col w-full">
      <div className="max-w-container-max mx-auto px-lg w-full pt-lg pb-3xl">
        {content}
      </div>
    </div>
  )
}
