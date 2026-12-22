import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/ui'
import { api } from '../lib/api'
import { DonutChart } from '../components/Charts'
import GuidanceTools from '../components/GuidanceTools'
import Liabilities from './Liabilities'
import {
  GUIDANCE_STORAGE_KEY,
  GUIDANCE_STEPS,
  analyzeFinance,
  buildGuidanceFormFromTransactions,
} from '../lib/guidanceHelpers'

const CHART_COLORS = ['#006c49', '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#64748b']
const VALID_TABS = ['tax', 'chat', 'debt', 'retirement']
const EMPTY_FORM = { income: '', emi: '', rent: '', food: '', transport: '', utilities: '', other: '' }

export default function FinancialGuidance() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY_FORM)
  const [result, setResult] = useState(null)

  const [isSimulating, setIsSimulating] = useState(false)
  const [isSimulatingMode, setIsSimulatingMode] = useState(false)
  const [backupForm, setBackupForm] = useState(null)
  const [syncLoading, setSyncLoading] = useState(false)
  const [syncStatusMsg, setSyncStatusMsg] = useState('')
  const [savedRealData, setSavedRealData] = useState(null)

  const urlTab = searchParams.get('tab')
  const mainTab = urlTab === 'liabilities' ? 'liabilities' : 'blueprint'
  usePageTitle(mainTab === 'liabilities' ? 'Guidance & Liabilities' : 'Financial Guidance')
  const [activeTab, setActiveTab] = useState(VALID_TABS.includes(urlTab) ? urlTab : 'tax')
  const [debts, setDebts] = useState([])

  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && VALID_TABS.includes(tab)) setActiveTab(tab)
  }, [searchParams])

  // Load real liabilities for Debt Payoff tab
  useEffect(() => {
    let ignore = false
    function loadDebts() {
      api.get('/liabilities.php')
        .then((res) => {
          if (!ignore) setDebts((res.data?.liabilities || []).filter((d) => Number(d.remaining_amount) > 0))
        })
        .catch(() => {})
    }
    loadDebts()
    window.addEventListener('selffin:refresh_data', loadDebts)
    return () => {
      ignore = true
      window.removeEventListener('selffin:refresh_data', loadDebts)
    }
  }, [])

  // Load saved guidance or profile income
  useEffect(() => {
    let ignore = false
    async function loadGuidance() {
      let activeUser = user
      if (!activeUser || activeUser.fixed_income === undefined) {
        try {
          const res = await api.get('/profile.php')
          if (!ignore && res.data?.user) activeUser = res.data.user
        } catch {}
      }

      const fixedAmt = activeUser?.has_fixed_income !== 0 && Number(activeUser?.fixed_income) > 0 ? Number(activeUser.fixed_income) : 0

      try {
        const saved = localStorage.getItem(GUIDANCE_STORAGE_KEY)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed.form) {
            if (fixedAmt > 0) {
              parsed.form.income = String(fixedAmt)
            }
            const nextResult = fixedAmt > 0 || !parsed.result ? analyzeFinance(parsed.form) : parsed.result
            if (!ignore) {
              setForm(parsed.form)
              setResult(nextResult)
              setSavedRealData({ form: parsed.form, result: nextResult })
              setIsSimulating(false)
            }
            return
          }
        }
      } catch {}

      if (fixedAmt > 0) {
        const initForm = { ...EMPTY_FORM, income: String(fixedAmt) }
        const initResult = analyzeFinance(initForm)
        if (!ignore) {
          setForm(initForm)
          setResult(initResult)
          setSavedRealData({ form: initForm, result: initResult })
          setIsSimulating(false)
        }
        try { localStorage.setItem(GUIDANCE_STORAGE_KEY, JSON.stringify({ form: initForm, result: initResult, isRealData: true })) } catch {}
      } else if (!ignore && !window.location.search.includes('tab=liabilities')) {
        setOpen(true)
      }
    }
    loadGuidance()
    return () => { ignore = true }
  }, [user])

  function startGuidance() {
    setIsSimulatingMode(false)
    setStep(0)
    if (user?.has_fixed_income !== 0 && Number(user?.fixed_income) > 0 && (!form.income || form.income === '0')) {
      setForm((f) => ({ ...f, income: String(user.fixed_income) }))
    }
    setOpen(true)
  }

  function openSimulation() {
    setBackupForm({ ...form })
    setIsSimulatingMode(true)
    setStep(0)
    setOpen(true)
  }

  function cancelModal() {
    if (backupForm && isSimulatingMode) setForm(backupForm)
    setOpen(false)
    setIsSimulatingMode(false)
  }

  const curr = GUIDANCE_STEPS[step]
  const val = form[curr?.key] ?? ''
  const canNext = val === '' || (!isNaN(Number(val)) && Number(val) >= 0)

  function handleNext() {
    if (step < GUIDANCE_STEPS.length - 1) {
      setStep((s) => s + 1)
      return
    }
    const computed = analyzeFinance(form)
    setResult(computed)
    setOpen(false)
    if (isSimulatingMode) {
      setIsSimulating(true)
      setIsSimulatingMode(false)
    } else {
      setIsSimulating(false)
      setSavedRealData({ form, result: computed })
      try { localStorage.setItem(GUIDANCE_STORAGE_KEY, JSON.stringify({ form, result: computed, isRealData: true })) } catch {}
    }
  }

  async function handleRecalculateRealData() {
    setSyncLoading(true)
    setSyncStatusMsg('')
    try {
      const [profileRes, txnsRes] = await Promise.all([api.get('/profile.php'), api.get('/transactions.php')])
      const profileUser = profileRes.data?.user || user
      const txns = txnsRes.data?.transactions || []
      const realForm = buildGuidanceFormFromTransactions(profileUser, txns, savedRealData?.form)
      const realResult = analyzeFinance(realForm)

      setForm(realForm)
      setResult(realResult)
      setSavedRealData({ form: realForm, result: realResult })
      setIsSimulating(false)
      try { localStorage.setItem(GUIDANCE_STORAGE_KEY, JSON.stringify({ form: realForm, result: realResult, isRealData: true })) } catch {}
      setSyncStatusMsg(`Updated from your real income (NPR ${Number(realForm.income).toLocaleString()}/mo) and transactions!`)
    } catch {
      setSyncStatusMsg('Could not sync real transaction data.')
    } finally {
      setSyncLoading(false)
    }
  }

  const pieData = result ? [
    { name: 'Rent', value: Number(form.rent) || 0 },
    { name: 'Food & Groceries', value: Number(form.food) || 0 },
    { name: 'EMIs', value: Number(form.emi) || 0 },
    { name: 'Transport & Utilities', value: (Number(form.transport) || 0) + (Number(form.utilities) || 0) },
    { name: 'Other Fixed', value: Number(form.other) || 0 },
    { name: 'Wants / Lifestyle', value: result.safeDiscretionaryCap },
    { name: 'Long-Term Savings', value: result.investAmt },
    { name: 'Monthly Reserve', value: result.saveAmt },
  ].filter((item) => item.value > 0) : []

  const totalSavingsPct = result?.income ? ((result.investAmt + result.saveAmt) / result.income) * 100 : 0
  const lowSavingsAlert = Boolean(result && result.income > 0 && totalSavingsPct < 20)
  const pieTotal = pieData.reduce((s, d) => s + d.value, 0)

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-lg md:pt-xl flex flex-col gap-xl mb-3xl">
        <header className="bg-surface-container-lowest p-xl rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-lg">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-label-md font-semibold">
              <span className="material-symbols-outlined text-[16px]">insights</span>
              Financial Guidance
            </span>
            <h1 className="font-headline-lg text-on-surface tracking-tight mt-1">
              {mainTab === 'liabilities' ? 'Loans & Liabilities' : 'Personal Financial Blueprint'}
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-2xl mt-1">
              {mainTab === 'liabilities'
                ? 'Track loans, credit dues, remaining balances, interest rates, and monthly EMIs synced with your debt payoff planner.'
                : 'Spending limits, savings split, Citizen Investment Trust (CIT) & Social Security Fund (SSF) tax deductions, debt payoff, and retirement planning.'}
            </p>
          </div>
          {mainTab === 'blueprint' && (
            <div className="flex flex-col gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="btn-outline text-body-sm gap-2 !py-2 flex-1 justify-center">
                  <span className="material-symbols-outlined text-[18px]">print</span> Print Report
                </button>
                {result && (
                  <button type="button" onClick={openSimulation} className="btn-outline text-body-sm gap-2 !py-2 flex-1 justify-center">
                    <span className="material-symbols-outlined text-[18px]">{isSimulating ? 'tune' : 'science'}</span>
                    {isSimulating ? 'Adjust Simulation' : 'Simulate'}
                  </button>
                )}
              </div>
              <button type="button" onClick={result ? handleRecalculateRealData : startGuidance} disabled={syncLoading} className="btn-primary text-body-sm gap-2 !py-2 w-full justify-center">
                <span className={`material-symbols-outlined text-[18px] ${syncLoading ? 'animate-spin' : ''}`}>{result ? 'sync' : 'play_arrow'}</span>
                {syncLoading ? 'Syncing Real Data...' : (result ? 'Recalculate with Real Finance Data' : 'Start Guidance')}
              </button>
            </div>
          )}
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/30 pb-2">
          {[
            { key: 'blueprint', label: 'Blueprint & Tools', icon: 'insights', params: {} },
            { key: 'liabilities', label: 'Loans & Liabilities', icon: 'credit_score', params: { tab: 'liabilities' } },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams(tab.params)}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-md py-2 rounded-xl text-xs sm:text-body-sm font-semibold transition-all cursor-pointer ${
                mainTab === tab.key ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {mainTab === 'liabilities' ? (
          <Liabilities embedded={true} />
        ) : (
          <>
            {!result ? (
              <div className="bg-surface-container-lowest p-3xl rounded-2xl border border-outline-variant/30 text-center flex flex-col items-center shadow-sm">
                <h2 className="font-headline-md text-on-surface">No financial plan created yet</h2>
                <p className="text-body-md text-on-surface-variant max-w-md mt-xs mb-xl">Answer 7 simple questions to generate your personalized blueprint.</p>
                <button type="button" onClick={startGuidance} className="btn-primary gap-2">Launch Questionnaire</button>
              </div>
            ) : (
              <div className="flex flex-col gap-xl">
            {syncStatusMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-md flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-body-sm font-medium">
                <span>{syncStatusMsg}</span>
                <button type="button" onClick={() => setSyncStatusMsg('')} className="p-1"><span className="material-symbols-outlined text-[18px]">close</span></button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
              <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm">
                <span className="text-body-sm text-on-surface-variant">Monthly Take-Home</span>
                <div className="font-headline-lg text-primary mt-md">NPR {result.income.toLocaleString()}</div>
              </div>
              <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm">
                <span className="text-body-sm text-on-surface-variant">Fixed Bills</span>
                <div className="font-headline-lg mt-md">NPR {result.fixedExpenses.toLocaleString()}</div>
                <p className="text-label-md text-on-surface-variant">{result.fixedRatio.toFixed(0)}% of income</p>
              </div>
              <div className="bg-surface-container-lowest p-lg rounded-xl border border-outline-variant/20 shadow-sm">
                <span className="text-body-sm text-on-surface-variant">Surplus Cash Flow</span>
                <div className={`font-headline-lg mt-md ${result.netLeft >= 0 ? 'text-emerald-700' : 'text-error'}`}>NPR {result.netLeft.toLocaleString()}</div>
              </div>
              <div className={`p-lg rounded-xl border shadow-sm ${result.healthColor}`}>
                <div className="flex justify-between"><span className="text-body-sm font-semibold">Health Score</span><b>{result.healthScore}/100</b></div>
                <p className="font-headline-sm font-bold mt-md">{result.healthStatus}</p>
              </div>
            </div>

            <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-xl shadow-sm space-y-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline-sm font-bold">Monthly Allocation Summary</h2>
                {lowSavingsAlert && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-error/10 text-error border border-error/30">
                    <span className="material-symbols-outlined text-[15px]">warning</span>
                    {result.netLeft < 0
                      ? 'Expenditure Alert: Expenses exceed monthly income'
                      : `Low Savings Alert (${totalSavingsPct.toFixed(0)}% < 20% target)`}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                <div className="bg-surface-container-low p-md rounded-xl"><span className="text-label-md uppercase font-bold text-on-surface-variant">1. Spend on Wants</span><p className="font-headline-md text-primary mt-1">NPR {result.safeDiscretionaryCap.toLocaleString()}</p></div>
                <div className="bg-surface-container-low p-md rounded-xl"><span className="text-label-md uppercase font-bold text-emerald-800 dark:text-emerald-400">2. Long-Term Savings</span><p className="font-headline-md text-emerald-700 dark:text-emerald-300 mt-1">NPR {result.investAmt.toLocaleString()}</p></div>
                <div className="bg-surface-container-low p-md rounded-xl"><span className="text-label-md uppercase font-bold text-primary">3. Monthly Reserve</span><p className={`font-headline-md mt-1 ${lowSavingsAlert ? 'text-error' : 'text-primary'}`}>NPR {result.saveAmt.toLocaleString()}</p></div>
              </div>
              <ul className="space-y-1.5 text-body-sm">
                {result.takeaways.map((tip, i) => <li key={i}>• {tip}</li>)}
              </ul>
            </section>

            <section className="bg-surface-container-lowest p-xl rounded-2xl border border-outline-variant/30 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-xl items-center">
              <div className="lg:col-span-6 flex flex-col items-center justify-center gap-md w-full py-sm">
                <DonutChart
                  data={pieData}
                  colors={CHART_COLORS}
                  centerTop={`NPR ${(pieTotal / 1000).toFixed(1)}k`}
                  centerBottom="Monthly Breakdown"
                  emptyTitle="NPR 0.00"
                  emptySubtitle="Enter income & expenses to view split"
                  size={200}
                  strokeWidth={22}
                />
                {pieData.length > 0 && (
                  <div className="grid grid-cols-2 gap-x-md gap-y-xs w-full max-w-sm text-xs text-on-surface-variant">
                    {pieData.map((entry, idx) => (
                      <div key={entry.name} className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} />
                        <span className="truncate">{entry.name} ({pieTotal > 0 ? Math.round((entry.value / pieTotal) * 100) : 0}%)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="lg:col-span-6 space-y-sm text-body-sm">
                {[
                  { label: 'Rent / Housing', amt: Number(form.rent) || 0, pct: result.rentRatio, limit: 30 },
                  { label: 'Food & Groceries', amt: Number(form.food) || 0, pct: result.income ? ((Number(form.food) || 0) / result.income) * 100 : 0, limit: 25 },
                  { label: 'EMIs & Loans', amt: Number(form.emi) || 0, pct: result.emiRatio, limit: 30 },
                  { label: 'Total Savings', amt: result.investAmt + result.saveAmt, pct: result.income ? ((result.investAmt + result.saveAmt) / result.income) * 100 : 0, limit: 20, isMin: true },
                ].map((row) => {
                  const isAlert = row.isMin ? row.pct < row.limit : row.pct > row.limit
                  return (
                    <div key={row.label} className={`p-md rounded-xl flex items-center justify-between ${isAlert ? 'bg-error/5 border border-error/25' : 'bg-surface-container-low'}`}>
                      <div><b>{row.label}</b><p className="text-label-md text-on-surface-variant">NPR {row.amt.toLocaleString()} ({row.pct.toFixed(0)}%)</p></div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isAlert ? 'bg-error/15 text-error border border-error/30' : 'bg-primary/10 text-primary'}`}>
                        {row.isMin
                          ? (row.pct >= row.limit ? 'Strong Savings' : `Low Savings (<${row.limit}%)`)
                          : (row.pct > row.limit ? `High (>${row.limit}%)` : `Healthy (≤${row.limit}%)`)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        )}

        <GuidanceTools
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          result={result}
          user={user}
          debts={debts}
          onOpenLiabilities={() => setSearchParams({ tab: 'liabilities' })}
        />
          </>
        )}

        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-surface-container-lowest rounded-3xl p-xl shadow-2xl w-full max-w-md border border-outline-variant/30 flex flex-col gap-lg">
              {isSimulatingMode && <div className="px-3 py-1.5 bg-amber-500/15 rounded-xl text-amber-800 text-label-md font-semibold">Simulation Mode (Temporary)</div>}
              <div className="flex justify-between text-label-md font-semibold">
                <span>Step {step + 1} of {GUIDANCE_STEPS.length}</span>
                <span className="text-primary">{Math.round(((step + 1) / GUIDANCE_STEPS.length) * 100)}%</span>
              </div>
              <div>
                <h3 className="font-headline-sm">{curr.label}</h3>
                <p className="text-body-sm text-on-surface-variant mb-md">{curr.desc}</p>
                <input
                  autoFocus
                  type="number"
                  min="0"
                  value={val}
                  onChange={(e) => setForm((f) => ({ ...f, [curr.key]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === 'Enter' && canNext) { e.preventDefault(); handleNext() } }}
                  placeholder={curr.placeholder}
                  className="w-full h-12 px-md bg-surface border-2 border-outline-variant/40 rounded-xl text-headline-sm font-semibold"
                />
              </div>
              <div className="flex items-center justify-between pt-md border-t border-outline-variant/20">
                <button type="button" onClick={cancelModal} className="btn-ghost text-body-sm !py-2">Cancel</button>
                <div className="flex gap-sm">
                  {step > 0 && <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className="btn-outline text-body-sm !py-2">Back</button>}
                  <button type="button" onClick={handleNext} disabled={!canNext} className="btn-primary text-body-sm !py-2">
                    {step === GUIDANCE_STEPS.length - 1 ? (isSimulatingMode ? 'Run Simulation' : 'Save & Analyze') : 'Next Step'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
