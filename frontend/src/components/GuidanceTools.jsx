import { useState } from 'react'
import { Link } from 'react-router-dom'
import { calcNepalTax, evaluatePurchase } from '../lib/guidanceHelpers'

const TOOL_TABS = [
  { id: 'tax', label: 'Nepal Tax Saver', icon: 'account_balance', desc: 'CIT / SSF / Life Ins.' },
  { id: 'chat', label: 'AI Purchase Advisor', icon: 'smart_toy', desc: 'Can I afford this?' },
  { id: 'debt', label: 'Debt Snowball / Avalanche', icon: 'credit_card', desc: 'Accelerate payoff' },
  { id: 'retirement', label: 'Retirement Planner', icon: 'beach_access', desc: 'Corpus & SIP goal' },
  { id: 'insurance', label: 'Term vs Endowment Coach', icon: 'health_and_safety', desc: 'Avoid policy traps' },
  { id: 'goals', label: 'Goal Timeline', icon: 'flag', desc: 'Zero EMI planning' },
]

function ToolHeader({ icon, title, subtitle, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-outline-variant/20">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </div>
        <div>
          <h3 className="font-headline-sm font-bold text-on-surface">{title}</h3>
          <p className="text-xs text-on-surface-variant">{subtitle}</p>
        </div>
      </div>
      {badge && (
        <span className="px-3 py-1 rounded-full text-xs bg-primary/10 text-primary font-bold border border-primary/20 self-start sm:self-auto">
          {badge}
        </span>
      )}
    </div>
  )
}

function RangeField({ label, hint, valueLabel, min, max, step = 1, value, onChange }) {
  return (
    <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-2">
      <div className="flex justify-between text-body-sm font-medium text-on-surface">
        <span>{label}</span>
        <span className="font-bold text-primary">{valueLabel}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
      <div className="text-label-md text-on-surface-variant">{hint}</div>
    </div>
  )
}

export default function GuidanceTools({ activeTab, setActiveTab, result, user, debts, onOpenLiabilities }) {
  const [citDeposit, setCitDeposit] = useState(150000)
  const [lifeInsurance, setLifeInsurance] = useState(35000)
  const [chatQuestion, setChatQuestion] = useState('')
  const [chatAmount, setChatAmount] = useState('')
  const [chatAnswer, setChatAnswer] = useState(null)
  const [debtStrategy, setDebtStrategy] = useState('avalanche')
  const [currentAge, setCurrentAge] = useState(25)
  const [retireAge, setRetireAge] = useState(60)
  const [expectedReturn, setExpectedReturn] = useState(11)
  const [selectedGoal, setSelectedGoal] = useState({ name: 'Workstation Laptop', target: 95000 })

  // Tax calculations
  const grossAnnual = (result?.income || 0) * 12
  const maxCit = Math.min(300000, Math.round(grossAnnual * 0.33))
  const actualCit = Math.min(citDeposit, maxCit)
  const actualIns = Math.min(lifeInsurance, 40000)
  const taxBefore = calcNepalTax(grossAnnual)
  const taxAfter = calcNepalTax(grossAnnual - (actualCit + actualIns))
  const taxSaved = Math.max(0, taxBefore - taxAfter)

  // Debt calculations (real MySQL liabilities)
  const sortedDebts = [...debts].sort((a, b) => {
    if (debtStrategy === 'avalanche') return (Number(b.interest_rate) || 0) - (Number(a.interest_rate) || 0)
    return (Number(a.remaining_amount) || 0) - (Number(b.remaining_amount) || 0)
  })
  const totalDebt = sortedDebts.reduce((sum, d) => sum + (Number(d.remaining_amount) || 0), 0)
  const totalMinEmi = sortedDebts.reduce((sum, d) => sum + (Number(d.monthly_emi) || 0), 0)
  const extraCash = Math.max(0, Math.round((result?.saveAmt || 5000) * 0.5))
  const monthsToPayoff = totalDebt > 0 && totalMinEmi + extraCash > 0 ? Math.max(1, Math.ceil(totalDebt / (totalMinEmi + extraCash))) : 0
  const weightedRate = totalDebt > 0 ? sortedDebts.reduce((s, d) => s + Number(d.remaining_amount) * (Number(d.interest_rate) / 100), 0) / totalDebt : 0
  const interestSaved = totalDebt > 0 && totalMinEmi > 0 && extraCash > 0 ? Math.max(0, Math.round(totalDebt * weightedRate * (monthsToPayoff / 12) * 0.35)) : 0

  // Retirement calculations (6.5% inflation, 4% withdrawal rule)
  const yearsToRetire = Math.max(1, retireAge - currentAge)
  const baseLivingCost = result?.fixedExpenses > 0 ? result.fixedExpenses : 40000
  const futureMonthlyExpense = Math.round(baseLivingCost * Math.pow(1.065, yearsToRetire))
  const retirementCorpus = Math.round((futureMonthlyExpense * 12) / 0.04)
  const monthlyRate = expectedReturn / 100 / 12
  const monthlySip = Math.round(retirementCorpus * (monthlyRate / (Math.pow(1 + monthlyRate, yearsToRetire * 12) - 1)))

  // Goal timeline
  const monthlySavings = Math.max(1, result?.saveAmt || 5000)
  const monthsToGoal = Math.ceil(selectedGoal.target / monthlySavings)

  function onEvaluatePurchase(e) {
    e.preventDefault()
    const amt = Number(chatAmount)
    if (!amt || amt <= 0) return
    setChatAnswer(evaluatePurchase(amt, chatQuestion.trim() || 'This purchase', result))
  }

  return (
    <section className="mt-md border border-outline-variant/30 rounded-2xl overflow-hidden shadow-sm bg-surface-container-lowest flex flex-col">
      <div className="flex flex-col md:flex-row border-b border-outline-variant/30">
        <div className="w-full md:w-80 shrink-0 bg-surface-container-low/60 p-4 md:border-r border-outline-variant/30 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">widgets</span>
          </div>
          <div>
            <h3 className="font-headline-sm font-bold text-on-surface leading-tight">Tools &amp; Modules</h3>
            <p className="text-[12px] text-on-surface-variant">6 Nepal Financial Utilities</p>
          </div>
        </div>
        <div className="flex-1 p-4 md:px-6 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">diamond</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline-sm font-bold text-on-surface">Financial Tools Suite</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">Nepal Edition</span>
            </div>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              CIT/SSF tax deductions, purchase advisor, real liability payoff, retirement simulation, insurance coach, and goal planner.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 min-h-[460px]">
        <div className="w-full md:w-80 shrink-0 bg-surface-container-low/40 p-3 md:border-r border-outline-variant/30 border-b md:border-b-0 grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-col gap-1.5">
          {TOOL_TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl transition-all ${
                  active ? 'bg-primary text-white shadow-xs font-semibold' : 'text-on-surface hover:bg-surface-container-lowest font-medium'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-[20px] ${active ? 'text-white' : 'text-primary'}`}>{tab.icon}</span>
                  <div className="min-w-0">
                    <span className="text-body-sm block truncate">{tab.label}</span>
                    <span className={`text-[11px] block truncate ${active ? 'text-white/80' : 'text-on-surface-variant'}`}>{tab.desc}</span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[18px] opacity-70">chevron_right</span>
              </button>
            )
          })}
        </div>

        <div className="flex-1 p-5 md:p-6">
          {activeTab === 'tax' && (
            <div>
              <ToolHeader icon="account_balance" title="Nepal Tax Saver" subtitle="CIT / SSF / Life Insurance Deductions" badge={`Tax Saved: NPR ${taxSaved.toLocaleString()}`} />
              <p className="text-body-sm text-on-surface-variant mb-4">
                Annual salary: <b className="text-on-surface">NPR {grossAnnual.toLocaleString()}</b>{user?.office_name ? ` (${user.office_name})` : ''}.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <RangeField label="CIT / SSF Deposit" valueLabel={`NPR ${actualCit.toLocaleString()}`} min={0} max={maxCit} step={10000} value={actualCit} onChange={setCitDeposit} hint={`Max allowed: NPR ${maxCit.toLocaleString()} (33% or 3L)`} />
                  <RangeField label="Life Insurance Premium" valueLabel={`NPR ${actualIns.toLocaleString()}`} min={0} max={40000} step={5000} value={actualIns} onChange={setLifeInsurance} hint="Max allowed: NPR 40,000" />
                </div>
                <div className="p-5 rounded-2xl bg-surface-container-low space-y-3 text-body-sm border border-outline-variant/20 flex flex-col justify-center">
                  <div className="flex justify-between"><span>Standard Tax:</span><b>NPR {taxBefore.toLocaleString()}</b></div>
                  <div className="flex justify-between"><span>Tax After Deductions:</span><b>NPR {taxAfter.toLocaleString()}</b></div>
                  <div className="flex justify-between pt-2 border-t border-outline-variant/20 font-bold text-primary text-body-md">
                    <span>Net Annual Tax Savings:</span><span>NPR {taxSaved.toLocaleString()}</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">*Based on Nepal Income Tax Act 2058 individual slabs.</p>
                </div>
              </div>
              <div className="mt-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div><b>CIT (Citizen Investment Trust)</b>: Retirement &amp; unit savings fund qualifying for tax deduction.</div>
                <div><b>SSF (Social Security Fund)</b>: State pension, medical &amp; social protection fund qualifying for tax deduction.</div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div>
              <ToolHeader icon="smart_toy" title="AI Purchase Advisor" subtitle="Evaluate affordability against your surplus cash flow" />
              <p className="text-body-sm text-on-surface-variant mb-4">
                Monthly surplus: <b className="text-on-surface">NPR {(result?.netLeft || 0).toLocaleString()}/mo</b>. Test any upcoming purchase:
              </p>
              <form onSubmit={onEvaluatePurchase} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-6">
                  <label className="text-label-md uppercase font-semibold text-on-surface-variant mb-1 block">Item / Plan Name</label>
                  <input type="text" placeholder="e.g. Laptop, Pokhara Trip" value={chatQuestion} onChange={(e) => setChatQuestion(e.target.value)} className="w-full h-11 px-3.5 bg-surface border border-outline-variant/40 rounded-xl text-body-sm" />
                </div>
                <div className="md:col-span-4">
                  <label className="text-label-md uppercase font-semibold text-on-surface-variant mb-1 block">Price (NPR)</label>
                  <input type="number" placeholder="e.g. 85000" value={chatAmount} onChange={(e) => setChatAmount(e.target.value)} className="w-full h-11 px-3.5 bg-surface border border-outline-variant/40 rounded-xl text-body-sm" />
                </div>
                <button type="submit" className="md:col-span-2 btn-primary h-11 text-body-sm font-semibold">Analyze</button>
              </form>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                {[{ title: 'Commuter Bike', cost: 85000 }, { title: 'Gaming Laptop', cost: 110000 }, { title: 'Pokhara Tour', cost: 25000 }].map((p) => (
                  <button key={p.title} type="button" onClick={() => { setChatQuestion(p.title); setChatAmount(String(p.cost)) }} className="px-3 py-1 bg-surface-container-low border border-outline-variant/25 rounded-lg text-xs font-medium hover:bg-surface-container">
                    {p.title} (NPR {p.cost.toLocaleString()})
                  </button>
                ))}
              </div>
              {chatAnswer && (
                <div className="mt-4 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/25">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-headline-sm font-bold">{chatAnswer.itemTitle}</span>
                    <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${chatAnswer.badgeColor}`}>{chatAnswer.verdict}</span>
                  </div>
                  <p className="text-body-sm text-on-surface">{chatAnswer.explanation}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'debt' && (
            <div>
              <ToolHeader icon="credit_card" title="Debt Payoff Engine" subtitle="Snowball vs. Avalanche strategy from your saved liabilities" />
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant/20">
                  <button type="button" onClick={() => setDebtStrategy('avalanche')} className={`px-3 py-1 rounded-lg text-xs font-bold ${debtStrategy === 'avalanche' ? 'bg-primary text-white' : 'text-on-surface-variant'}`}>
                    Avalanche (Highest %)
                  </button>
                  <button type="button" onClick={() => setDebtStrategy('snowball')} className={`px-3 py-1 rounded-lg text-xs font-bold ${debtStrategy === 'snowball' ? 'bg-primary text-white' : 'text-on-surface-variant'}`}>
                    Snowball (Smallest Balance)
                  </button>
                </div>
                {onOpenLiabilities ? (
                  <button type="button" onClick={onOpenLiabilities} className="text-xs font-semibold text-primary hover:underline cursor-pointer">
                    Manage Liabilities →
                  </button>
                ) : (
                  <Link to="/dashboard/financial-guidance?tab=liabilities" className="text-xs font-semibold text-primary hover:underline">
                    Manage Liabilities →
                  </Link>
                )}
              </div>

              {sortedDebts.length === 0 ? (
                <div className="p-6 rounded-2xl bg-surface-container-low border border-dashed border-outline-variant/40 text-center space-y-2 mb-4">
                  <p className="font-semibold">No active liabilities saved yet</p>
                  {onOpenLiabilities ? (
                    <button type="button" onClick={onOpenLiabilities} className="inline-block px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer">
                      Add Loans in Liabilities →
                    </button>
                  ) : (
                    <Link to="/dashboard/financial-guidance?tab=liabilities" className="inline-block px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
                      Add Loans in Liabilities →
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  {sortedDebts.map((d, idx) => (
                    <div key={d.id} className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20">
                      <div className="flex justify-between items-baseline mb-1">
                        <span className="font-semibold text-body-md">#{idx + 1} {d.name}</span>
                        <span className="font-headline-sm font-bold text-primary">NPR {Number(d.remaining_amount).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-body-sm text-on-surface-variant">
                        <span>Interest: <b>{d.interest_rate}% p.a.</b></span>
                        <span>Min EMI: <b>NPR {Number(d.monthly_emi).toLocaleString()}</b></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div><span className="text-label-md text-on-surface-variant uppercase font-bold">Total Remaining</span><p className="font-headline-md font-bold mt-1">NPR {totalDebt.toLocaleString()}</p></div>
                <div><span className="text-label-md text-on-surface-variant uppercase font-bold">Debt Free In</span><p className="font-headline-md font-bold text-primary mt-1">{monthsToPayoff > 0 ? `${monthsToPayoff} Months` : 'Debt Free'}</p></div>
                <div><span className="text-label-md text-primary uppercase font-bold">Est. Interest Saved</span><p className="font-headline-md font-bold text-primary mt-1">~NPR {interestSaved.toLocaleString()}</p></div>
              </div>
            </div>
          )}

          {activeTab === 'retirement' && (
            <div>
              <ToolHeader icon="beach_access" title="Retirement Corpus Simulator" subtitle="Inflation-protected nest egg forecast (6.5% inflation)" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-5">
                <RangeField
                  label="Current Age"
                  valueLabel={`${currentAge} yrs`}
                  min={18}
                  max={55}
                  value={currentAge}
                  onChange={(val) => {
                    setCurrentAge(val)
                    if (retireAge <= val) setRetireAge(Math.min(70, val + 5))
                  }}
                  hint="Min 18 to 55"
                />
                <RangeField
                  label="Retirement Age"
                  valueLabel={`${retireAge} yrs`}
                  min={Math.max(50, currentAge + 1)}
                  max={70}
                  value={retireAge}
                  onChange={setRetireAge}
                  hint="Target age"
                />
                <RangeField label="Expected Return" valueLabel={`${expectedReturn}% p.a.`} min={8} max={16} value={expectedReturn} onChange={setExpectedReturn} hint="Mutual funds / equity" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 text-center">
                <div><span className="text-label-md text-on-surface-variant uppercase font-bold">Years to Grow</span><p className="font-headline-md font-bold mt-1">{yearsToRetire} Years</p></div>
                <div><span className="text-label-md text-on-surface-variant uppercase font-bold">Target Corpus</span><p className="font-headline-md font-bold text-primary mt-1">NPR {(retirementCorpus / 10000000).toFixed(2)} Cr</p></div>
                <div><span className="text-label-md text-primary uppercase font-bold">Monthly SIP Needed</span><p className="font-headline-md font-bold text-primary mt-1">NPR {monthlySip.toLocaleString()}/mo</p></div>
              </div>
            </div>
          )}

          {activeTab === 'insurance' && (
            <div>
              <ToolHeader icon="health_and_safety" title="Insurance & Credit Coach" subtitle="Pure Term Life vs. Endowment Policies" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-1.5 text-body-sm">
                  <div className="font-bold text-primary">Recommended: Pure Term Plan</div>
                  <div>Target Cover (12× annual): <b>NPR {((result?.income || 60000) * 12 * 12).toLocaleString()}</b></div>
                  <div>Annual Cost: <b>~NPR 14,000 / year</b> — invest the rest in SIPs.</div>
                </div>
                <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1.5 text-body-sm">
                  <div className="font-bold">Avoid: Endowment Policies</div>
                  <div>Annual Cost: <b className="text-error">~NPR 150,000+ / year</b> for the same cover.</div>
                  <div>Return: <b>4%–5%</b> (trails 6.5% inflation, locked 20 yrs).</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 text-xs space-y-1">
                <p className="font-bold text-body-sm">Nepal CIB Rating Tips:</p>
                <p>• Pay EMIs on time every month and keep credit card usage below 30%.</p>
                <p>• Avoid co-signing loans without collateral guarantees.</p>
              </div>
            </div>
          )}

          {activeTab === 'goals' && (
            <div>
              <ToolHeader icon="flag" title="Goal & Purchase Timeline" subtitle="Zero loan interest planning" />
              <div className="flex flex-wrap gap-2 mb-4">
                {[{ name: 'Workstation Laptop', target: 95000 }, { name: 'Commuter Bike', target: 250000 }, { name: 'Vacation Trip', target: 55000 }].map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => setSelectedGoal(g)}
                    className={`px-3.5 py-1.5 rounded-xl text-body-sm font-semibold border ${selectedGoal.name === g.name ? 'bg-primary text-white border-primary' : 'bg-surface-container-low border-outline-variant/30'}`}
                  >
                    {g.name} (NPR {(g.target / 1000).toFixed(0)}k)
                  </button>
                ))}
              </div>
              <div className="p-5 rounded-2xl bg-surface-container-low border border-outline-variant/20 space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-body-md">{selectedGoal.name}</span>
                  <span className="font-headline-md font-bold text-primary">NPR {selectedGoal.target.toLocaleString()}</span>
                </div>
                <p className="text-body-sm text-on-surface-variant">Saving <b>NPR {monthlySavings.toLocaleString()}/mo</b> funds this in <b>{monthsToGoal} months</b> (100% cash, zero interest).</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
