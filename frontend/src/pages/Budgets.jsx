import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { usePreferences } from '../context/PreferencesContext'
import { useAuth } from '../context/AuthContext'
import { getBsMonthRange, shiftBsMonth } from '../lib/nepaliDate'
import { money, monthLabel, shiftMonth, percent } from '../lib/format'
import { Spinner } from '../components/ui/Feedback'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Categories from './Categories'
import {
  getCategoryBenchmark,
  calculateSuggestedBudget,
  getSpendingAnalysis,
} from '../lib/budgetRecommendations'

const GUIDELINES = [
  ['Rent & Housing', '25%'],
  ['Food & Dining', '15%'],
  ['Transportation', '10%'],
  ['Utilities & Bills', '8%'],
  ['Education', '10%'],
  ['Healthcare', '5%'],
  ['Shopping', '8%'],
  ['Entertainment', '5%'],
]

const PRESET_AMOUNTS = [500, 1000, 2000, 5000]

function getCategoryIcon(name = '') {
  const n = String(name).toLowerCase()
  if (n.includes('rent') || n.includes('hous') || n.includes('room')) return 'home'
  if (n.includes('transport') || n.includes('car') || n.includes('travel') || n.includes('fuel') || n.includes('bus')) return 'directions_car'
  if (n.includes('food') || n.includes('din') || n.includes('restaur')) return 'restaurant'
  if (n.includes('grocer')) return 'shopping_cart'
  if (n.includes('entertain') || n.includes('mov') || n.includes('game') || n.includes('hobby')) return 'movie'
  if (n.includes('shop') || n.includes('cloth')) return 'shopping_bag'
  if (n.includes('bill') || n.includes('utilit') || n.includes('electric') || n.includes('wifi') || n.includes('water')) return 'receipt_long'
  if (n.includes('health') || n.includes('medic') || n.includes('doctor')) return 'medical_services'
  if (n.includes('educat') || n.includes('tuition') || n.includes('school') || n.includes('college')) return 'school'
  if (n.includes('saving') || n.includes('invest')) return 'savings'
  return 'category'
}

function BudgetCategoryCard({ item, effectiveIncome, period, onEdit, onRevert }) {
  const analysis = getSpendingAnalysis(item.spent, item.activeLimit, effectiveIncome, item.category_name)
  const over = item.isOver
  const warn = !over && item.spent >= item.activeLimit * 0.8
  const pct = item.activeLimit > 0 ? Math.min((item.spent / item.activeLimit) * 100, 100) : 0

  let barColor = 'bg-primary dark:bg-emerald-500'
  let iconStyle = 'bg-primary/10 text-primary dark:bg-emerald-500/15 dark:text-emerald-400'
  if (over) {
    barColor = 'bg-error dark:bg-red-500'
    iconStyle = 'bg-error/15 text-error dark:bg-red-950/40 dark:text-red-400'
  } else if (warn) {
    barColor = 'bg-amber-500'
    iconStyle = 'bg-amber-500/15 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
  }

  return (
    <div className="bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl p-5 border border-outline-variant/30 dark:border-slate-700/80 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col gap-4 group">
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${barColor}`} />

      {/* Top row: icon, title badges, and action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-xs ${iconStyle}`}>
            <span className="material-symbols-outlined text-[24px]">{getCategoryIcon(item.category_name)}</span>
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h4 className="font-bold text-base text-on-surface dark:text-slate-100 truncate">
                {item.category_name}
              </h4>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-container-high dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 border border-outline-variant/20 dark:border-slate-700 shrink-0"
                title={item.benchmark.tip}
              >
                <span className="material-symbols-outlined text-[13px]">adjust</span>
                Target: {item.targetPercent}% of income
              </span>
              {item.hasCustom ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-emerald-500/20 dark:text-emerald-300 border border-primary/20 shrink-0">
                  <span className="material-symbols-outlined text-[13px]">tune</span>
                  Custom Limit
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-container dark:bg-slate-800/80 text-on-surface-variant dark:text-slate-400 shrink-0">
                  <span className="material-symbols-outlined text-[13px]">auto_mode</span>
                  Auto ({item.targetPercent}%)
                </span>
              )}
            </div>
            <span className="text-xs text-on-surface-variant dark:text-slate-400 leading-relaxed mt-0.5">
              {item.benchmark.tip}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
          {item.hasCustom && (
            <button
              type="button"
              onClick={() => onRevert(item)}
              title={`Revert to suggested guideline (${money(item.suggestedAmount)})`}
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl text-on-surface-variant dark:text-slate-400 hover:text-error dark:hover:text-red-400 hover:bg-error/10 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">restart_alt</span>
              <span>Revert</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(item)}
            className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors cursor-pointer border ${
              item.hasCustom
                ? 'bg-primary/10 text-primary dark:bg-emerald-500/15 dark:text-emerald-400 hover:bg-primary/20 border-primary/20'
                : 'bg-surface-container-high dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-primary/10 hover:text-primary border-outline-variant/30 dark:border-slate-700'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">tune</span>
            <span>{item.hasCustom ? 'Edit Limit' : 'Customize'}</span>
          </button>
        </div>
      </div>

      {/* Spending amounts and status badge */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="flex flex-wrap justify-between items-baseline gap-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant dark:text-slate-400">Spent:</span>
            <span className={`font-mono-finance text-lg sm:text-xl font-bold ${over ? 'text-error dark:text-red-400' : 'text-on-surface dark:text-slate-100'}`}>
              {money(item.spent)}
            </span>
            <span className="text-xs text-on-surface-variant dark:text-slate-400">
              of <strong className="font-mono-finance text-on-surface dark:text-slate-200">{money(item.activeLimit)}</strong> ({item.hasCustom ? 'Custom' : 'Suggested'})
            </span>
          </div>

          <div className={`px-2.5 py-1 rounded-xl text-xs flex items-center gap-1 ${
            over
              ? 'font-bold bg-error/10 text-error dark:bg-red-950/40 dark:text-red-400'
              : warn
              ? 'font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'font-semibold bg-surface-container-high dark:bg-slate-800 text-on-surface-variant dark:text-slate-300'
          }`}>
            <span className={`material-symbols-outlined text-[14px] ${!over && !warn ? 'text-primary dark:text-emerald-400' : ''}`}>
              {over ? 'error' : warn ? 'warning' : 'check_circle'}
            </span>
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
            {item.hasCustom && (
              <span className="text-primary dark:text-emerald-400 font-semibold">
                Applies to {monthLabel(period)} only
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function BudgetLimitModal({
  open,
  onClose,
  onSubmit,
  saving,
  form,
  setForm,
  categories,
  budgetList,
  effectiveIncome,
  period,
  formError,
  onCategorySelect,
  onLimitTypeChange,
}) {
  const matchedCat = categories.find((c) => String(c.id) === String(form.category_id))
  const activeCatName = form.category_name || matchedCat?.name || categories[0]?.name || ''
  const activeBenchmark = getCategoryBenchmark(activeCatName)
  const activeSuggested = calculateSuggestedBudget(activeCatName, effectiveIncome)
  const activeBudget = budgetList.find((b) => String(b.category_id) === String(form.category_id))

  const optionClass = (selected) =>
    `group relative flex flex-col justify-between text-left p-3.5 rounded-2xl border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
      selected
        ? 'border-primary dark:border-emerald-500 bg-primary/[0.08] dark:bg-emerald-500/10 shadow-xs ring-2 ring-primary/20 dark:ring-emerald-500/20'
        : 'border-outline-variant/40 dark:border-slate-700 bg-surface-container-low/60 dark:bg-slate-800/40 hover:border-outline-variant dark:hover:border-slate-600'
    }`

  return (
    <Modal open={open} onClose={onClose} title="Customize Category Limit" maxWidth="max-w-lg">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {!form.isEditing && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="b-cat" className="text-xs font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-400">
              Expense Category
            </label>
            <select
              id="b-cat"
              value={form.category_id}
              onChange={onCategorySelect}
              className="w-full h-11 px-3.5 rounded-xl border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm font-semibold"
            >
              <option value="">Choose an expense category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}

        {form.category_id && (
          <div className="p-3.5 rounded-2xl bg-surface-container-low/80 dark:bg-slate-800/80 border border-outline-variant/30 dark:border-slate-700 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">{getCategoryIcon(activeCatName)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base text-on-surface dark:text-slate-100 truncate">{activeCatName}</h3>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-emerald-500/15 dark:text-emerald-400 border border-primary/20 shrink-0">
                  Target: {activeBenchmark.targetPercent}% of income
                </span>
              </div>
              <div className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5">
                {activeBudget
                  ? <>Spent: <strong className="text-on-surface dark:text-slate-200 font-mono-finance">{money(activeBudget.spent)}</strong> • Active limit: <strong className="text-on-surface dark:text-slate-200 font-mono-finance">{money(activeBudget.activeLimit)}</strong></>
                  : activeBenchmark.tip}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-400">
            Choose Limit Option
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button type="button" onClick={() => onLimitTypeChange('suggested')} disabled={!form.category_id} className={optionClass(form.limitType === 'suggested')}>
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="font-bold text-xs flex items-center gap-1.5 text-on-surface dark:text-slate-200">
                    <span className="material-symbols-outlined text-[17px] text-primary">auto_mode</span>
                    Suggested Limit
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">Auto {activeBenchmark.targetPercent}%</span>
                </div>
                <div className="text-lg font-mono-finance font-bold text-primary dark:text-emerald-400">
                  {money(activeSuggested.suggestedAmount)}
                </div>
              </div>
              <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-2">Auto-adjusted each month from income.</p>
            </button>

            <button type="button" onClick={() => onLimitTypeChange('custom')} disabled={!form.category_id} className={optionClass(form.limitType === 'custom')}>
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="font-bold text-xs flex items-center gap-1.5 text-on-surface dark:text-slate-200">
                    <span className="material-symbols-outlined text-[17px] text-primary">tune</span>
                    Custom Limit
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-container-high dark:bg-slate-700 text-on-surface-variant dark:text-slate-300">Monthly</span>
                </div>
                <div className="text-lg font-mono-finance font-bold text-on-surface dark:text-slate-100">
                  {form.limitType === 'custom' && form.amount ? money(parseFloat(form.amount) || 0) : 'Set Custom'}
                </div>
              </div>
              <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-2">Fixed ceiling for {monthLabel(period)}.</p>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="b-amt" className="text-xs font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-400">
              Monthly Spending Limit
            </label>
            <span className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400">
              {form.limitType === 'suggested' ? 'Locked to formula' : `For ${monthLabel(period)} only`}
            </span>
          </div>
          <div className="relative flex items-center">
            <span className="absolute left-4 font-bold text-sm text-on-surface-variant dark:text-slate-400 select-none">NPR</span>
            <input
              id="b-amt"
              type="number"
              min="1"
              step="100"
              disabled={form.limitType === 'suggested'}
              placeholder="e.g. 5000"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              aria-invalid={!!formError}
              className={`w-full h-12 pl-16 pr-4 rounded-xl border font-mono-finance text-base font-semibold outline-none ${
                form.limitType === 'suggested'
                  ? 'bg-surface-container-high/60 dark:bg-slate-900/60 border-outline-variant/30 text-primary dark:text-emerald-400 cursor-not-allowed'
                  : 'bg-surface dark:bg-slate-900 border-outline-variant/50 dark:border-slate-600 text-on-surface dark:text-slate-100 focus:border-primary focus:ring-2 focus:ring-primary/20'
              }`}
            />
          </div>

          {form.limitType === 'suggested' ? (
            <div className="flex items-center justify-between text-[11px] text-on-surface-variant dark:text-slate-400 pt-0.5">
              <span>Updates automatically each month based on income.</span>
              <button type="button" onClick={() => onLimitTypeChange('custom')} className="text-primary dark:text-emerald-400 font-semibold hover:underline cursor-pointer ml-2 shrink-0">
                Edit custom limit
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-on-surface-variant dark:text-slate-400 font-medium">Quick presets:</span>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, amount: String(activeSuggested.suggestedAmount) }))}
                className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-surface-container-high dark:bg-slate-800 hover:bg-primary/10 hover:text-primary border border-outline-variant/30 cursor-pointer"
              >
                Suggested ({money(activeSuggested.suggestedAmount)})
              </button>
              {PRESET_AMOUNTS.map((stepAmt) => (
                <button
                  key={stepAmt}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, amount: String(Math.max(0, (parseFloat(f.amount) || 0) + stepAmt)) }))}
                  className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-surface-container-high dark:bg-slate-800 hover:bg-primary/10 hover:text-primary border border-outline-variant/30 cursor-pointer"
                >
                  +{money(stepAmt)}
                </button>
              ))}
            </div>
          )}
        </div>

        {formError && <Alert tone="danger">{formError}</Alert>}

        <div className="flex items-center justify-end gap-3 mt-1 pt-4 border-t border-outline-variant/20 dark:border-slate-700/60">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2.5 rounded-xl font-semibold text-xs text-on-surface-variant hover:bg-surface-container cursor-pointer disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary rounded-xl px-5 py-2.5 font-semibold text-xs shadow-sm flex items-center gap-1.5 disabled:opacity-50">
            <span className="material-symbols-outlined text-[17px]">{form.limitType === 'suggested' ? 'auto_mode' : 'check'}</span>
            {saving ? 'Saving…' : (form.limitType === 'suggested' ? 'Use Suggested Limit' : 'Save Custom Limit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Budgets() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'categories' ? 'categories' : 'budgets'
  usePageTitle(activeTab === 'categories' ? 'Manage Categories' : 'Budgets')
  const { dateMode } = usePreferences()
  const { user } = useAuth()

  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7))
  const bsRange = useMemo(() => getBsMonthRange(`${period}-15`), [period])
  const [budgets, setBudgets] = useState(null)
  const [categories, setCategories] = useState([])
  const [monthlyIncome, setMonthlyIncome] = useState(0)
  const [filterMode, setFilterMode] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ category_id: '', category_name: '', amount: '', limitType: 'suggested', isEditing: false, notes: '' })
  const [formError, setFormError] = useState('')
  const [error, setError] = useState('')
  const [revertingBudget, setRevertingBudget] = useState(null)
  const [revertLoading, setRevertLoading] = useState(false)
  const [savingBudget, setSavingBudget] = useState(false)
  const saveBudgetRef = useRef(false)
  const revertBusyRef = useRef(false)

  const reloadCategories = useCallback(() => {
    api.get('/categories.php')
      .then((r) => setCategories(r.data.categories.filter((c) => c.type === 'expense')))
      .catch(() => {})
  }, [])

  const load = useCallback(() => {
    setBudgets(null)
    const rangeParams = (dateMode === 'BS' && bsRange)
      ? `&start_date=${bsRange.startDate}&end_date=${bsRange.endDate}`
      : ''
    api.get(`/budgets.php?period=${period}${rangeParams}`)
      .then((r) => {
        setBudgets(r.data.budgets)
        const inc = Number(r.data.monthly_income) || Number(r.data.base_salary) || Number(user?.fixed_income) || 0
        setMonthlyIncome(inc)
      })
      .catch((err) => setError(err.message))
  }, [period, dateMode, bsRange, user?.fixed_income])

  useEffect(load, [load])
  useEffect(() => { reloadCategories() }, [reloadCategories])

  const effectiveIncome = monthlyIncome > 0 ? monthlyIncome : (Number(user?.fixed_income) || 0)

  const budgetList = (budgets || []).map((b) => {
    const { suggestedAmount, targetPercent, benchmark } = calculateSuggestedBudget(b.category_name, effectiveIncome)
    const hasCustom = b.has_custom_budget && b.custom_budget_amount !== null
    const activeLimit = hasCustom ? b.custom_budget_amount : suggestedAmount
    return { ...b, suggestedAmount, targetPercent, benchmark, hasCustom, activeLimit, isOver: b.spent > activeLimit }
  })

  const totalBudget = budgetList.reduce((s, b) => s + b.activeLimit, 0)
  const totalSpent = budgetList.reduce((s, b) => s + b.spent, 0)
  const overCount = budgetList.filter((b) => b.isOver).length
  const customCount = budgetList.filter((b) => b.hasCustom).length
  const spendingCount = budgetList.filter((b) => b.spent > 0).length

  const filteredBudgets = budgetList.filter((b) => {
    if (filterMode === 'spending') return b.spent > 0
    if (filterMode === 'custom') return b.hasCustom
    if (filterMode === 'over') return b.isOver
    return true
  })

  const changeMonth = (delta) => {
    if (dateMode === 'BS') {
      setPeriod(shiftBsMonth(`${period}-15`, delta).slice(0, 7))
    } else {
      setPeriod((p) => shiftMonth(p, delta))
    }
  }

  const openModal = (item = null) => {
    setFormError('')
    const target = item || budgetList[0] || categories[0]
    const catId = target ? String(target.category_id || target.id) : ''
    const catName = target ? (target.category_name || target.name) : ''
    const { suggestedAmount } = calculateSuggestedBudget(catName, effectiveIncome)
    const hasCustom = Boolean(item?.hasCustom)
    setForm({
      category_id: catId,
      category_name: catName,
      amount: hasCustom ? String(item.custom_budget_amount) : String(suggestedAmount),
      limitType: hasCustom ? 'custom' : 'suggested',
      isEditing: Boolean(item),
      notes: item?.notes || '',
    })
    setModalOpen(true)
  }

  const handleCategorySelect = (e) => {
    const catId = e.target.value
    const cat = categories.find((c) => String(c.id) === String(catId)) || budgetList.find((b) => String(b.category_id) === String(catId))
    const catName = cat ? (cat.name || cat.category_name) : ''
    const { suggestedAmount } = calculateSuggestedBudget(catName, effectiveIncome)
    setForm((prev) => ({
      ...prev,
      category_id: catId,
      category_name: catName,
      amount: prev.limitType === 'suggested' ? (catId ? String(suggestedAmount) : '') : prev.amount,
    }))
  }

  const handleLimitTypeChange = (type) => {
    const catName = form.category_name || (categories.find((c) => String(c.id) === String(form.category_id))?.name) || ''
    const { suggestedAmount } = calculateSuggestedBudget(catName, effectiveIncome)
    setForm((prev) => ({
      ...prev,
      limitType: type,
      amount: type === 'suggested' ? (catName ? String(suggestedAmount) : '') : prev.amount,
    }))
  }

  const saveBudget = async (e) => {
    e.preventDefault()
    if (saveBudgetRef.current) return
    if (!form.category_id) return setFormError('Choose a category to set a budget.')
    if (form.limitType === 'suggested') {
      saveBudgetRef.current = true
      setSavingBudget(true)
      try {
        await api.delete(`/budgets.php?category_id=${Number(form.category_id)}&period=${period}`)
        setModalOpen(false)
        load()
      } catch (err) {
        setFormError(err.message)
      } finally {
        saveBudgetRef.current = false
        setSavingBudget(false)
      }
      return
    }
    const finalAmount = parseFloat(form.amount)
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      return setFormError('Enter a budget limit greater than zero.')
    }
    saveBudgetRef.current = true
    setSavingBudget(true)
    try {
      await api.post('/budgets.php', { category_id: Number(form.category_id), amount: finalAmount, period, notes: form.notes || '' })
      setModalOpen(false)
      load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      saveBudgetRef.current = false
      setSavingBudget(false)
    }
  }

  const confirmRevert = async () => {
    if (!revertingBudget || revertBusyRef.current) return
    revertBusyRef.current = true
    setRevertLoading(true)
    try {
      const query = revertingBudget.id
        ? `id=${revertingBudget.id}`
        : `category_id=${revertingBudget.category_id}&period=${period}`
      await api.delete(`/budgets.php?${query}`)
      setRevertingBudget(null)
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      revertBusyRef.current = false
      setRevertLoading(false)
    }
  }

  const filterButtons = [
    { key: 'all', label: `All (${budgetList.length})` },
    { key: 'spending', label: `With Spending (${spendingCount})` },
    { key: 'custom', label: `Custom Limits (${customCount})` },
    ...(overCount > 0 ? [{ key: 'over', label: `Over Limit (${overCount})`, danger: true }] : []),
  ]

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-2xl pb-3xl">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-xl">
          <div className="flex flex-col gap-sm">
            <h1 className="font-display-lg text-on-background">{activeTab === 'categories' ? 'Budgets & Categories' : 'Budgets'}</h1>
            <p className="font-body-lg text-on-surface-variant max-w-2xl">
              {activeTab === 'categories'
                ? 'Manage your income and expense categories, customize tags, and align them with your budget limits.'
                : 'Set limits, track your spending, and maintain financial discipline across all your categories.'}
            </p>
          </div>
          {activeTab === 'budgets' && (
            <div className="flex items-center gap-md bg-surface-container-low rounded-xl p-xs shadow-sm">
              <button aria-label="Previous month" onClick={() => changeMonth(-1)} className="p-sm rounded-lg hover:bg-surface-container-high text-on-surface-variant flex items-center cursor-pointer">
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </button>
              <div className="flex items-center gap-sm px-md">
                <span className="material-symbols-outlined text-primary text-[20px]">calendar_month</span>
                <span className="font-headline-sm text-on-surface min-w-[150px] text-center" aria-live="polite">
                  {dateMode === 'BS' && bsRange ? (
                    <span className="flex flex-col items-center leading-tight">
                      <span className="font-bold text-primary">{bsRange.monthName} {bsRange.bsYear}</span>
                      <span className="text-[10px] font-normal text-on-surface-variant">({bsRange.startDate} ~ {bsRange.endDate})</span>
                    </span>
                  ) : monthLabel(period)}
                </span>
              </div>
              <button aria-label="Next month" disabled={period >= new Date().toISOString().slice(0, 7)} onClick={() => changeMonth(1)} className="p-sm rounded-lg hover:bg-surface-container-high text-on-surface-variant flex items-center disabled:opacity-50 cursor-pointer">
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </button>
            </div>
          )}
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/30 pb-2">
          {[
            { key: 'budgets', label: 'Monthly Budgets', icon: 'account_balance_wallet', params: {} },
            { key: 'categories', label: 'Manage Categories', icon: 'category', params: { tab: 'categories' } },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams(tab.params)}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-md py-2 rounded-xl text-xs sm:text-body-sm font-semibold transition-all ${
                activeTab === tab.key ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}

        {activeTab === 'categories' ? (
          <Categories embedded={true} onCategoryChange={reloadCategories} />
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
            <div className="lg:col-span-4 flex flex-col gap-xl">
              <div className="bg-primary text-on-primary rounded-2xl p-lg shadow-xl flex flex-col gap-xl">
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline-sm opacity-90">Total Monthly Budget</h2>
                    {effectiveIncome > 0 && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white">
                        {((totalBudget / effectiveIncome) * 100).toFixed(0)}% of Income
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-xs">
                    <span className="font-body-md opacity-80">NPR</span>
                    <span className="text-2xl sm:text-3xl xl:text-4xl font-bold tracking-tight">{totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  {effectiveIncome > 0 && (
                    <p className="text-xs text-white/80 mt-0.5">
                      Monthly income baseline: <strong className="text-white">{money(effectiveIncome)}</strong>
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-md">
                  <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full bg-white rounded-full transition-all duration-700" style={{ width: `${Math.min(totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0, 100)}%` }} />
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="flex flex-col">
                      <span className="font-label-md uppercase tracking-wider opacity-80">Total Spent</span>
                      <span className="font-headline-md font-mono-finance">{money(totalSpent)}</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="font-label-md uppercase tracking-wider opacity-80">{totalSpent > totalBudget ? 'Overspent' : 'Remaining'}</span>
                      <span className="font-headline-md font-mono-finance">{money(Math.abs(totalBudget - totalSpent))}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-2xl p-lg shadow-md flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-sm text-primary">
                    <span className="material-symbols-outlined text-[24px]">lightbulb</span>
                    <h3 className="font-headline-sm text-on-surface">Budget Insight</h3>
                  </div>
                  {effectiveIncome > 0 && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      Income: {money(effectiveIncome, { decimals: false })}
                    </span>
                  )}
                </div>
                {budgets === null ? <Spinner label="" /> : overCount > 0 ? (
                  <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-sm font-semibold flex items-start gap-2">
                    <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                    <span>
                      Expenditure Alert: {overCount} {overCount === 1 ? 'category has' : 'categories have'} exceeded the monthly budget limit.
                    </span>
                  </div>
                ) : (
                  <p className="font-body-md text-on-surface-variant leading-relaxed">
                    {totalBudget === 0
                      ? `No budgets set for ${monthLabel(period)} yet.`
                      : `You have used ${percent(totalSpent, totalBudget)}% of your combined budgets this month.`}
                  </p>
                )}
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 flex flex-col gap-1.5 text-xs text-on-surface-variant">
                  <span className="font-semibold text-on-surface flex items-center gap-1 text-[12px]">
                    <span className="material-symbols-outlined text-[15px] text-primary">pie_chart</span>
                    Recommended Spending Guidelines:
                  </span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                    {GUIDELINES.map(([name, pct]) => <span key={name}>• {name}: <strong>{pct}</strong></span>)}
                  </div>
                </div>
                <button onClick={() => openModal()} className="bg-primary text-on-primary font-headline-sm py-2.5 px-lg rounded-xl shadow-md hover:bg-primary/90 flex items-center justify-center gap-sm cursor-pointer">
                  <span className="material-symbols-outlined text-[22px]">tune</span>
                  Customize Budget Limits
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
                <div>
                  <h3 className="font-headline-md text-on-surface font-bold tracking-tight">Category Breakdown</h3>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5">
                    Suggested limits auto-calculate from your income. You can customize any category.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/30 overflow-x-auto shrink-0">
                  {filterButtons.map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setFilterMode(btn.key)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer ${
                        filterMode === btn.key
                          ? (btn.danger ? 'bg-error text-white' : 'bg-primary text-white')
                          : (btn.danger ? 'text-error hover:bg-error/10' : 'text-on-surface-variant hover:text-on-surface')
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {budgets === null ? (
                <div className="p-xl bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl border border-outline-variant/30"><Spinner label="Loading budgets…" /></div>
              ) : filteredBudgets.length === 0 ? (
                <div className="bg-surface-container-lowest dark:bg-[#1e293b] rounded-2xl p-xl border border-outline-variant/30">
                  <EmptyState
                    icon="category"
                    title={filterMode === 'custom' ? 'No custom limits set yet' : 'No categories found'}
                    hint={filterMode === 'custom' ? 'All categories are using their automatic suggested limits.' : 'Try selecting All to view all categories.'}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-md">
                  {filteredBudgets.map((b) => (
                    <BudgetCategoryCard
                      key={b.category_id}
                      item={b}
                      effectiveIncome={effectiveIncome}
                      period={period}
                      onEdit={openModal}
                      onRevert={setRevertingBudget}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <BudgetLimitModal
        open={modalOpen}
        onClose={() => !savingBudget && setModalOpen(false)}
        onSubmit={saveBudget}
        saving={savingBudget}
        form={form}
        setForm={setForm}
        categories={categories}
        budgetList={budgetList}
        effectiveIncome={effectiveIncome}
        period={period}
        formError={formError}
        onCategorySelect={handleCategorySelect}
        onLimitTypeChange={handleLimitTypeChange}
      />

      <ConfirmDialog
        open={Boolean(revertingBudget)}
        onClose={() => !revertLoading && setRevertingBudget(null)}
        onConfirm={confirmRevert}
        loading={revertLoading}
        title="Revert to Suggested Limit?"
        message={`Revert ${revertingBudget?.category_name} back to automatic suggested limit of ${money(revertingBudget?.suggestedAmount)} (${revertingBudget?.targetPercent}% of income)?`}
        confirmText="Revert to Suggested"
      />
    </div>
  )
}
