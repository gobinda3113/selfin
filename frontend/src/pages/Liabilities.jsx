import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { money, percent } from '../lib/format'
import { Spinner } from '../components/ui/Feedback'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'

const INITIAL_FORM = {
  name: '',
  total_amount: '',
  remaining_amount: '',
  interest_rate: '',
  monthly_emi: '',
}

export default function Liabilities({ embedded = false } = {}) {
  usePageTitle(embedded ? undefined : 'Liabilities & Loans')
  const [liabilities, setLiabilities] = useState(null)
  const [summary, setSummary] = useState({
    total_liabilities: 0,
    total_original: 0,
    total_emi: 0,
    annual_interest: 0,
  })
  const [accounts, setAccounts] = useState([])
  const [form, setForm] = useState(INITIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [payingItem, setPayingItem] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [payAccountId, setPayAccountId] = useState('')
  const [payBusy, setPayBusy] = useState(false)

  const [deletingItem, setDeletingItem] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const addBusyRef = useRef(false)
  const payBusyRef = useRef(false)
  const deleteBusyRef = useRef(false)

  const load = useCallback(() => {
    api.get('/liabilities.php')
      .then((res) => {
        setLiabilities(res.data.liabilities || [])
        if (res.data.summary) setSummary(res.data.summary)
      })
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    load()
    api.get('/accounts.php').then((r) => setAccounts(r.data.accounts || [])).catch(() => {})
  }, [load])

  const notifyUpdate = () => window.dispatchEvent(new CustomEvent('selffin:refresh_data'))

  const handleAdd = async (e) => {
    e.preventDefault()
    if (addBusyRef.current) return
    setError('')
    const name = form.name.trim()
    const total = parseFloat(form.total_amount)
    if (name.length < 2) return setError('Enter a liability or loan name.')
    if (!Number.isFinite(total) || total <= 0) return setError('Total amount must be greater than zero.')

    const remaining = form.remaining_amount !== '' ? parseFloat(form.remaining_amount) : total
    if (!Number.isFinite(remaining) || remaining < 0) return setError('Remaining amount cannot be negative.')

    addBusyRef.current = true
    setSaving(true)
    try {
      await api.post('/liabilities.php', {
        name,
        total_amount: total,
        remaining_amount: Math.min(remaining, total),
        interest_rate: parseFloat(form.interest_rate) || 0,
        monthly_emi: parseFloat(form.monthly_emi) || 0,
      })
      setForm(INITIAL_FORM)
      load()
      notifyUpdate()
    } catch (err) {
      setError(err.message)
    } finally {
      addBusyRef.current = false
      setSaving(false)
    }
  }

  const openPayModal = (item) => {
    setError('')
    setPayingItem(item)
    const suggested = item.monthly_emi > 0 ? Math.min(item.monthly_emi, item.remaining_amount) : item.remaining_amount
    setPayAmount(suggested > 0 ? String(suggested) : '')
    setPayAccountId(accounts[0]?.id ? String(accounts[0].id) : '')
  }

  const handlePay = async (e) => {
    e.preventDefault()
    if (!payingItem || payBusyRef.current) return
    const amt = parseFloat(payAmount)
    if (!Number.isFinite(amt) || amt <= 0) return setError('Payment amount must be greater than zero.')
    payBusyRef.current = true
    setPayBusy(true)
    setError('')
    try {
      await api.put(`/liabilities.php?id=${payingItem.id}`, {
        action: 'pay',
        pay_amount: amt,
        account_id: payAccountId ? Number(payAccountId) : 0,
      })
      setPayingItem(null)
      load()
      notifyUpdate()
    } catch (err) {
      setError(err.message)
    } finally {
      payBusyRef.current = false
      setPayBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingItem || deleteBusyRef.current) return
    deleteBusyRef.current = true
    setDeleteBusy(true)
    try {
      await api.delete(`/liabilities.php?id=${deletingItem.id}`)
      setDeletingItem(null)
      load()
      notifyUpdate()
    } catch (err) {
      setError(err.message)
    } finally {
      deleteBusyRef.current = false
      setDeleteBusy(false)
    }
  }

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const body = (
    <div className="flex flex-col gap-2xl">
      {!embedded && (
        <header>
          <h1 className="font-display-lg text-on-surface mb-xs">Liabilities &amp; Loans</h1>
          <p className="font-body-md text-on-surface-variant">
            Track loans, credit dues, remaining balances, interest rates, and monthly EMIs in MySQL.
          </p>
        </header>
      )}

      {error && <Alert tone="danger" title="Check input">{error}</Alert>}

        {/* Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant/20">
            <span className="text-body-sm text-on-surface-variant font-medium">Remaining Liabilities</span>
            <p className="font-headline-lg text-error font-mono-finance mt-sm">{money(summary.total_liabilities)}</p>
            <span className="text-body-xs text-on-surface-variant">Total debt left to pay</span>
          </div>
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant/20">
            <span className="text-body-sm text-on-surface-variant font-medium">Original Loan Total</span>
            <p className="font-headline-lg text-on-surface font-mono-finance mt-sm">{money(summary.total_original)}</p>
            <span className="text-body-xs text-on-surface-variant">Initial borrowed principal</span>
          </div>
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant/20">
            <span className="text-body-sm text-on-surface-variant font-medium">Monthly EMI Burden</span>
            <p className="font-headline-lg text-primary font-mono-finance mt-sm">{money(summary.total_emi)}</p>
            <span className="text-body-xs text-on-surface-variant">Combined monthly installments</span>
          </div>
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant/20">
            <span className="text-body-sm text-on-surface-variant font-medium">Est. Annual Interest</span>
            <p className="font-headline-lg text-amber-600 dark:text-amber-400 font-mono-finance mt-sm">{money(summary.annual_interest)}</p>
            <span className="text-body-xs text-on-surface-variant">Yearly cost on current balance</span>
          </div>
        </section>

        {/* Add Liability Form */}
        <section className="bg-surface-container rounded-2xl p-lg shadow-sm border border-outline-variant/20">
          <h2 className="font-headline-sm text-on-surface mb-md">Add Loan / Liability</h2>
          <form onSubmit={handleAdd} noValidate className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-md items-end">
            <div className="lg:col-span-2">
              <label htmlFor="l-name" className="block font-label-md text-on-surface-variant mb-xs">Liability Name *</label>
              <input
                id="l-name"
                type="text"
                maxLength={100}
                placeholder="e.g. Education Loan, Bike Loan"
                value={form.name}
                onChange={setField('name')}
                className="w-full h-10 px-md bg-surface text-on-surface rounded-lg border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label htmlFor="l-total" className="block font-label-md text-on-surface-variant mb-xs">Total Loan (NPR) *</label>
              <input
                id="l-total"
                type="number"
                min="1"
                step="any"
                placeholder="150000"
                value={form.total_amount}
                onChange={setField('total_amount')}
                className="w-full h-10 px-md bg-surface text-on-surface rounded-lg border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label htmlFor="l-rem" className="block font-label-md text-on-surface-variant mb-xs">Remaining (NPR)</label>
              <input
                id="l-rem"
                type="number"
                min="0"
                step="any"
                placeholder="Same as total"
                value={form.remaining_amount}
                onChange={setField('remaining_amount')}
                className="w-full h-10 px-md bg-surface text-on-surface rounded-lg border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label htmlFor="l-rate" className="block font-label-md text-on-surface-variant mb-xs">Interest (% p.a.)</label>
              <input
                id="l-rate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                placeholder="12.5"
                value={form.interest_rate}
                onChange={setField('interest_rate')}
                className="w-full h-10 px-md bg-surface text-on-surface rounded-lg border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex gap-sm">
              <div className="flex-1">
                <label htmlFor="l-emi" className="block font-label-md text-on-surface-variant mb-xs">EMI (NPR)</label>
                <input
                  id="l-emi"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="5000"
                  value={form.monthly_emi}
                  onChange={setField('monthly_emi')}
                  className="w-full h-10 px-md bg-surface text-on-surface rounded-lg border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-lg self-end bg-primary text-on-primary font-label-md rounded-lg hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Adding…' : 'Add'}
              </button>
            </div>
          </form>
        </section>

        {/* Liabilities List */}
        {liabilities === null ? (
          <div className="p-xl bg-surface-container-lowest rounded-xl"><Spinner label="Loading liabilities…" /></div>
        ) : liabilities.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl p-xl border border-outline-variant/20">
            <EmptyState
              icon="credit_score"
              title="No liabilities recorded"
              hint="Add any loans, EMIs, or credit dues above to track payoff progress and net worth."
            />
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {liabilities.map((item) => {
              const paid = Math.max(0, item.total_amount - item.remaining_amount)
              const paidPct = percent(paid, item.total_amount)
              const annualCost = Math.round((item.remaining_amount * item.interest_rate) / 100)
              const isCleared = item.remaining_amount <= 0

              return (
                <div key={item.id} className="bg-surface-container-lowest rounded-2xl p-lg shadow-sm border border-outline-variant/20 flex flex-col gap-md">
                  <div className="flex items-start justify-between gap-md">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-headline-sm text-on-surface font-bold">{item.name}</h3>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          {item.interest_rate}% p.a.
                        </span>
                        {isCleared && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                            Paid Off
                          </span>
                        )}
                      </div>
                      <p className="text-body-sm text-on-surface-variant mt-1">
                        EMI: <strong className="text-on-surface">{money(item.monthly_emi)}/mo</strong> • Yearly Interest: <strong className="text-on-surface">{money(annualCost)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCleared && (
                        <button
                          type="button"
                          onClick={() => openPayModal(item)}
                          className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                        >
                          Record Payment
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        className="p-1.5 rounded-lg text-on-surface-variant/60 hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                        title="Delete liability"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-xs">
                    <div className="flex justify-between text-body-sm">
                      <span className="text-on-surface-variant">
                        Remaining: <strong className="font-mono-finance text-error">{money(item.remaining_amount)}</strong>
                      </span>
                      <span className="text-on-surface-variant">
                        Total: <strong className="font-mono-finance text-on-surface">{money(item.total_amount)}</strong>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${Math.min(100, paidPct)}%` }} />
                    </div>
                    <span className="text-[11px] text-on-surface-variant">{paidPct}% paid off ({money(paid)} cleared)</span>
                  </div>
                </div>
              )
            })}
          </section>
        )}
    </div>
  )

  return (
    <>
      {embedded ? (
        body
      ) : (
        <div className="flex flex-col w-full px-4 sm:px-lg">
          <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl pb-3xl">
            {body}
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal open={Boolean(payingItem)} onClose={() => !payBusy && setPayingItem(null)} title={`Pay ${payingItem?.name || ''}`}>
        <form onSubmit={handlePay} className="flex flex-col gap-4">
          <div>
            <label htmlFor="pay-amt" className="block text-xs font-bold uppercase text-on-surface-variant mb-1">
              Payment Amount (NPR)
            </label>
            <input
              id="pay-amt"
              type="number"
              min="1"
              step="any"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-outline-variant/50 bg-surface text-on-surface font-mono-finance"
              required
            />
          </div>
          <div>
            <label htmlFor="pay-acc" className="block text-xs font-bold uppercase text-on-surface-variant mb-1">
              Deduct From Account (Optional)
            </label>
            <select
              id="pay-acc"
              value={payAccountId}
              onChange={(e) => setPayAccountId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-outline-variant/50 bg-surface text-on-surface"
            >
              <option value="">Update balance only (no transaction log)</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setPayingItem(null)} className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={payBusy} className="btn-primary px-5 py-2 rounded-xl text-xs font-semibold">
              {payBusy ? 'Saving…' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingItem)}
        onClose={() => !deleteBusy && setDeletingItem(null)}
        onConfirm={handleDelete}
        loading={deleteBusy}
        title="Delete Liability?"
        message={`Remove "${deletingItem?.name}" from your liabilities list?`}
        confirmText="Delete"
      />
    </>
  )
}
