const nprFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactFormatter = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function money(value, { sign = false, decimals = true } = {}) {
  const n = Number(value) || 0
  const formatted = decimals
    ? nprFormatter.format(Math.abs(n))
    : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n))
  const signChar = n < 0 ? '-' : sign ? '+' : ''
  return `Rs ${signChar}${formatted}`
}

export function moneyCompact(value) {
  return compactFormatter.format(Number(value) || 0)
}

export function signedMoney(value, type) {
  const isIncome = type === 'income'
  return `${isIncome ? '+' : '-'} ${money(Math.abs(value))}`
}

export function dateShort(iso) {
  if (!iso) return ''
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function monthLabel(period) {
  if (!period || !/^\d{4}-\d{2}$/.test(period)) return period
  const [y, m] = period.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export function shiftMonth(period, delta) {
  const [y, m] = period.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function toLocalISO(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO() {
  return toLocalISO(new Date())
}

export function monthStartISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function addDays(iso, days) {
  const base = iso || todayISO()
  const [y, m, d] = base.slice(0, 10).split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return toLocalISO(date)
}

export function percent(part, whole) {
  if (!whole) return 0
  return Math.round((part / whole) * 100)
}

