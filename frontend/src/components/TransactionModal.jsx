import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { todayISO } from '../lib/format'
import { formatDate } from '../lib/nepaliDate'
import Modal from './ui/Modal'
import BsDateInput from './BsDateInput'
import { Alert } from '../components/ui/Alert'
import { useAuth } from '../context/AuthContext'

export default function TransactionModal({ onClose, onSaved, accounts, categories }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category_id: '',
    account_id: accounts[0]?.id ? String(accounts[0].id) : '',
    description: '',
    transaction_date: todayISO(),
  })

  useEffect(() => {
    if (!form.account_id && accounts.length > 0) {
      setForm((f) => ({ ...f, account_id: String(accounts[0].id) }))
    }
  }, [accounts, form.account_id])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submittingRef = useRef(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const visibleCategories = categories.filter((c) => c.type === form.type)

  const handleTypeSelect = (t) => {
    if (t === 'income') {
      const salaryCat = categories.find((c) => c.type === 'income' && /salary|wage|job|payroll|earning/i.test(c.name))
      const hasSalary = user?.has_fixed_income !== 0 && Number(user?.fixed_income) > 0
      setForm((f) => ({
        ...f,
        type: 'income',
        category_id: salaryCat?.id ? String(salaryCat.id) : '',
        amount: hasSalary && (!f.amount || f.amount === '') ? String(user.fixed_income) : f.amount,
        description: hasSalary && !f.description ? (user?.office_name ? `${user.office_name} Salary` : 'Monthly Salary') : f.description,
      }))
    } else {
      setForm((f) => ({ ...f, type: 'expense', category_id: '' }))
    }
  }

  async function save(e) {
    e.preventDefault()
    if (submittingRef.current) return
    const amount = parseFloat(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter an amount greater than zero.')
    if (!form.account_id) return setError('Choose an account.')
    submittingRef.current = true
    setError('')
    setSaving(true)
    try {
      await api.post('/transactions.php', {
        ...form,
        amount,
        category_id: form.category_id === '' ? null : Number(form.category_id),
      })
      onSaved()
    } catch (err) {
      submittingRef.current = false
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Add Transaction" maxWidth="max-w-xl">
      <form onSubmit={save} noValidate className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Transaction type" className="grid grid-cols-2 gap-1 rounded-xl bg-surface-container dark:bg-slate-900/60 p-1 border border-outline-variant/20 dark:border-slate-700/60">
          {['expense', 'income'].map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={form.type === t}
              className={`rounded-lg px-3 py-2.5 font-semibold transition-all ${
                form.type === t
                  ? (t === 'expense'
                      ? 'bg-error/15 text-error dark:text-red-400 font-bold shadow-xs'
                      : 'bg-primary/15 text-primary dark:text-emerald-400 font-bold shadow-xs')
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => handleTypeSelect(t)}
            >
              {t === 'expense' ? '− Expense' : '+ Income'}
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="t-amount" className="label !mb-0">Amount</label>
            {form.type === 'income' && user?.has_fixed_income !== 0 && Number(user?.fixed_income) > 0 && (
              <button
                type="button"
                onClick={() => {
                  const salaryCat = categories.find((c) => c.type === 'income' && /salary|wage|job|payroll|earning/i.test(c.name))
                  setForm((f) => ({
                    ...f,
                    amount: String(user.fixed_income),
                    category_id: salaryCat?.id ? String(salaryCat.id) : f.category_id,
                    description: user?.office_name ? `${user.office_name} Salary` : 'Monthly Salary',
                  }))
                }}
                className="text-xs text-primary dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                title="Auto-fill your monthly salary"
              >
                Auto-fill Salary (NPR {Number(user.fixed_income).toLocaleString()})
              </button>
            )}
          </div>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-on-surface-variant">Rs</span>
            <input
              id="t-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              className="input !pl-11 money"
              placeholder="0.00"
              value={form.amount}
              onChange={set('amount')}
              aria-invalid={!!error && !form.amount}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="t-date" className="label !mb-0">Date (BS)</label>
              {form.transaction_date && (
                <span className="text-xs font-semibold text-primary">
                  {formatDate(form.transaction_date)}
                </span>
              )}
            </div>
            <BsDateInput
              id="t-date"
              className="input flex"
              value={form.transaction_date}
              max={todayISO()}
              onChange={(val) => setForm((f) => ({ ...f, transaction_date: val }))}
            />
          </div>
          <div>
            <label htmlFor="t-account" className="label">Account</label>
            <select id="t-account" className="input" value={form.account_id} onChange={set('account_id')}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-cat" className="label">Category</label>
            <select id="t-cat" className="input" value={form.category_id} onChange={set('category_id')}>
              <option value="">Uncategorized</option>
              {visibleCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="t-desc" className="label">Description</label>
            <input
              id="t-desc"
              className="input"
              placeholder="e.g. Bhatbhateni Supermarket"
              maxLength={120}
              value={form.description}
              onChange={set('description')}
            />
          </div>
        </div>

        {error && <Alert tone="danger">{error}</Alert>}

        <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant/20 dark:border-slate-700/60">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary shadow-sm" disabled={saving}>
            {saving ? 'Saving…' : 'Save Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
