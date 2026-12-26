import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { money, todayISO, addDays } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { formatDate, bsMonthStartISO, adToBs } from '../lib/nepaliDate'
import { readUserCache, writeUserCache } from '../lib/cache'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { CategoryIcon } from '../components/AppIcons'
import TransactionModal from '../components/TransactionModal'
import BsDateInput from '../components/BsDateInput'
import Reports from './Reports'

const PAGE_SIZES = [10, 50, 100, 250, 500]

function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
}

export default function Transactions() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'reports' ? 'reports' : 'ledger'
  usePageTitle(activeTab === 'reports' ? 'Transactions & Reports' : 'Transactions')
  const { user } = useAuth()
  const location = useLocation()
  const [txns, setTxns] = useState(() => readUserCache(user?.id, 'txns_default') || [])
  const [hasLoaded, setHasLoaded] = useState(() => Boolean(readUserCache(user?.id, 'txns_default')))
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [activePreset, setActivePreset] = useState('month')
  const [searchText, setSearchText] = useState('')
  const [filters, setFilters] = useState(() => ({
    from: bsMonthStartISO(),
    to: todayISO(),
    type: '',
    category_id: '',
    search: '',
  }))
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [showModal, setShowModal] = useState(false)
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState('')
  const [importDate, setImportDate] = useState(todayISO())
  const [showImportDate, setShowImportDate] = useState(false)
  const [pendingFile, setPendingFile] = useState(null)
  const [showSizeMenu, setShowSizeMenu] = useState(false)
  const searchTimer = useRef(null)
  const importRef = useRef(null)
  const sizeMenuRef = useRef(null)
  const importBusyRef = useRef(false)
  const deleteBusyRef = useRef(false)

  const loadTxns = useCallback(() => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
    const isDefaultMonth = !filters.type && !filters.category_id && !filters.search && filters.from === bsMonthStartISO()
    api
      .get(`/transactions.php?${params.toString()}`)
      .then((res) => {
        const rows = res.data.transactions || []
        setTxns(rows)
        setHasLoaded(true)
        if (isDefaultMonth) writeUserCache(user?.id, 'txns_default', rows)
      })
      .catch((err) => {
        setHasLoaded(true)
        setError(err.message)
      })
  }, [filters, user?.id])

  useEffect(() => { loadTxns() }, [loadTxns])

  useEffect(() => {
    api.get('/accounts.php').then((r) => setAccounts(r.data.accounts)).catch(() => {})
    api.get('/categories.php').then((r) => setCategories(r.data.categories)).catch(() => {})
  }, [])

  useEffect(() => {
    if (location.state?.openAdd) setShowModal(true)
  }, [location.state])

  useEffect(() => { setPage(1) }, [filters, pageSize])

  useEffect(() => {
    function onDocClick(e) {
      if (sizeMenuRef.current && !sizeMenuRef.current.contains(e.target)) setShowSizeMenu(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const filtered = txns || []
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const visible = useMemo(
    () => filtered.slice(start, start + pageSize),
    [filtered, start, pageSize]
  )

  const setF = (key) => (e) => {
    const value = e.target.value
    if (key === 'from' || key === 'to') {
      setActivePreset(null)
    }
    if (key === 'search') {
      setSearchText(value)
      clearTimeout(searchTimer.current)
      searchTimer.current = setTimeout(() => setFilters((f) => ({ ...f, search: value })), 300)
    } else {
      setFilters((f) => ({ ...f, [key]: value }))
    }
  }

  const clearAllFilters = () => {
    clearTimeout(searchTimer.current)
    setActivePreset(null)
    setSearchText('')
    setFilters({ from: '', to: '', type: '', category_id: '', search: '' })
  }

  const applyDayPreset = (preset) => {
    setActivePreset(preset)
    const today = todayISO()
    if (preset === 'today') setFilters((f)=>({ ...f, from: today, to: today }))
    else if (preset === '7d') setFilters((f)=>({ ...f, from: addDays(today, -6), to: today }))
    else if (preset === '30d') setFilters((f)=>({ ...f, from: addDays(today, -29), to: today }))
    else if (preset === 'month') {
      setFilters((f)=>({ ...f, from: bsMonthStartISO(today), to: today }))
    }
    else if (preset === 'all') setFilters((f)=>({ ...f, from: '', to: '' }))
  }

  const exportCsv = () => {
    const params = new URLSearchParams({ action: 'export' })
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
    window.open(`/api/transactions.php?${params.toString()}`, '_blank')
  }

  const importCsv = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 2 * 1024 * 1024) return setError('CSV exceeds 2 MB limit.')
    setPendingFile(file)
    setShowImportDate(true)
  }

  const doImport = async () => {
    if (!pendingFile || importBusyRef.current) return
    importBusyRef.current = true
    setImporting(true)
    setImportMsg('')
    setError('')
    setShowImportDate(false)
    try {
      const fd = new FormData()
      fd.append('file', pendingFile)
      fd.append('default_date', importDate)
      const res = await api.post('/import_csv.php', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      if (res.data.success) {
        setImportMsg(`Imported ${res.data.imported} transaction(s)${res.data.skipped ? `, skipped ${res.data.skipped}` : ''}.`)
        loadTxns()
        api.get('/categories.php').then(r=>setCategories(r.data.categories)).catch(()=>{})
        api.get('/accounts.php').then(r=>setAccounts(r.data.accounts)).catch(()=>{})
        window.dispatchEvent(new CustomEvent('selffin:refresh_data'))
      } else {
        setError(res.data.message || 'Import failed')
      }
    } catch (err) {
      setError(err.message || 'Import failed')
    } finally {
      importBusyRef.current = false
      setImporting(false)
      setPendingFile(null)
      setTimeout(()=>setImportMsg(''), 4000)
    }
  }

  const [deletingTxn, setDeletingTxn] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const requestDelete = (t) => {
    setDeletingTxn(t)
  }

  const confirmDelete = async () => {
    if (!deletingTxn || deleteBusyRef.current) return
    deleteBusyRef.current = true
    setDeleteLoading(true)
    try {
      await api.delete(`/transactions.php?id=${deletingTxn.id}`)
      setDeletingTxn(null)
      loadTxns()
      window.dispatchEvent(new CustomEvent('selffin:refresh_data'))
    } catch (err) {
      setError(err.message)
    } finally {
      deleteBusyRef.current = false
      setDeleteLoading(false)
    }
  }

  const hasAnyFilter = Object.values(filters).some(Boolean)

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-xl mb-3xl">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-lg">
          <div className="min-w-0">
            <h1 className="text-3xl sm:text-4xl lg:text-display-lg font-bold text-on-surface mb-xs tracking-tight">
              {activeTab === 'reports' ? 'Transactions & Reports' : 'Transactions'}
            </h1>
            <p className="font-body-md text-on-surface-variant">
              {activeTab === 'reports'
                ? 'Analyze your financial flow, salary inflows, and categorized spending.'
                : 'Review and manage your financial activity.'}
            </p>
          </div>
          {activeTab === 'ledger' && (
            <div className="flex items-center gap-2 sm:gap-md flex-wrap w-full md:w-auto">
              <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={importCsv} />
              <button 
                className="h-10 px-3 sm:px-md flex items-center justify-center gap-1.5 sm:gap-sm bg-transparent text-xs sm:text-label-md font-label-md text-on-surface hover:bg-surface-variant/50 transition-colors rounded disabled:opacity-50"
                onClick={()=>importRef.current?.click()} 
                disabled={importing}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]">upload</span>
                {importing ? 'IMPORTING…' : 'IMPORT CSV'}
              </button>
              <button 
                className="h-10 px-3 sm:px-md flex items-center justify-center gap-1.5 sm:gap-sm bg-transparent text-xs sm:text-label-md font-label-md text-on-surface hover:bg-surface-variant/50 transition-colors rounded disabled:opacity-50"
                onClick={exportCsv} 
                disabled={filtered.length === 0}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]">download</span>
                EXPORT CSV
              </button>
              <button 
                className="h-10 px-4 sm:px-lg flex items-center justify-center gap-1.5 sm:gap-sm bg-primary text-xs sm:text-label-md font-label-md text-on-primary hover:bg-primary-fixed-dim hover:text-on-primary-fixed transition-colors shadow-sm rounded w-full sm:w-auto"
                onClick={() => setShowModal(true)}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]">add</span>
                ADD TRANSACTION
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/30 pb-2">
          {[
            { key: 'ledger', label: 'Transaction Ledger', icon: 'receipt_long', params: {} },
            { key: 'reports', label: 'Reports & Analytics', icon: 'bar_chart', params: { tab: 'reports' } },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams(tab.params)}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-md py-2 rounded-xl text-xs sm:text-body-sm font-semibold transition-all cursor-pointer ${
                activeTab === tab.key ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'reports' ? (
          <Reports embedded={true} />
        ) : (
          <div>

        {error && <div className="mb-lg"><Alert tone="danger" title="Something went wrong">{error}</Alert></div>}
        {importMsg && <div className="mb-lg"><Alert tone="success" title="Import done">{importMsg}</Alert></div>}

        {showImportDate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="bg-surface-container-lowest dark:bg-[#1e293b] border border-outline-variant/30 dark:border-slate-700 rounded-2xl p-xl shadow-2xl w-full max-w-sm">
              <h3 className="font-headline-sm text-on-surface mb-sm">Import CSV</h3>
              <p className="text-body-sm text-on-surface-variant mb-md">Fallback BS date for rows without a date:</p>
              <BsDateInput value={importDate} max={todayISO()} onChange={setImportDate} className="w-full h-10 mb-md" />
              <p className="text-body-sm text-on-surface-variant mb-lg">File: <span className="font-medium text-on-surface">{pendingFile?.name}</span> — will use this date only where CSV date is empty.</p>
              <div className="flex gap-md justify-end">
                <button onClick={()=>{setShowImportDate(false); setPendingFile(null)}} disabled={importing} className="px-lg py-sm rounded-xl border border-outline text-on-surface disabled:opacity-50 cursor-pointer">Cancel</button>
                <button onClick={doImport} disabled={importing} className="px-lg py-sm rounded-xl bg-primary text-on-primary disabled:opacity-50 cursor-pointer">{importing ? 'Importing…' : 'Import'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Quick day presets */}
        <div className="flex flex-wrap items-center gap-sm mb-lg">
          <span className="text-body-sm text-on-surface-variant py-2">Quick filter:</span>
          {[
            { k: 'today', l: 'Today' },
            { k: '7d', l: 'Last 7 days' },
            { k: '30d', l: 'Last 30 days' },
            { k: 'month', l: `This Month (${adToBs(todayISO())?.monthName || 'BS'})` },
            { k: 'all', l: 'All time' },
          ].map((p) => {
            const isActive = activePreset === p.k
            return (
              <button
                key={p.k}
                onClick={() => applyDayPreset(p.k)}
                className={`px-md py-2 rounded-full border text-body-sm transition-colors cursor-pointer ${
                  isActive
                    ? 'border-primary bg-primary text-on-primary font-semibold shadow-xs'
                    : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {p.l}
              </button>
            )
          })}
        </div>

        {/* Filters & Search */}
        <div className="bg-surface-container rounded-xl p-lg shadow-sm mb-xl grid grid-cols-1 sm:grid-cols-2 lg:flex items-end gap-md">
          <div className="sm:col-span-2 lg:flex-1 w-full lg:min-w-[180px]">
            <label className="block font-label-md text-on-surface-variant mb-xs">Search</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input 
                className="w-full h-10 pl-2xl pr-md bg-surface text-on-surface font-body-md rounded focus:outline-none focus:ring-1 focus:ring-primary shadow-[inset_0_0_0_1px_#CBD5E1] transition-shadow" 
                placeholder="Search description..." 
                type="text"
                value={searchText}
                onChange={setF('search')}
              />
            </div>
          </div>
          <div className="w-full lg:w-48">
            <label className="block font-label-md text-on-surface-variant mb-xs">From Date (BS)</label>
            <BsDateInput
              value={filters.from}
              max={filters.to || todayISO()}
              allowEmpty
              placeholder="From BS date"
              onChange={(val) => {
                setActivePreset(null)
                setFilters((f) => ({ ...f, from: val }))
              }}
              className="h-10"
            />
          </div>
          <div className="w-full lg:w-48">
            <label className="block font-label-md text-on-surface-variant mb-xs">To Date (BS)</label>
            <BsDateInput
              value={filters.to}
              min={filters.from}
              max={todayISO()}
              allowEmpty
              placeholder="To BS date"
              onChange={(val) => {
                setActivePreset(null)
                setFilters((f) => ({ ...f, to: val }))
              }}
              className="h-10"
            />
          </div>
          <div className="w-full lg:w-36">
            <label className="block font-label-md text-on-surface-variant mb-xs">Type</label>
            <select 
              className="w-full h-10 px-md bg-surface text-on-surface font-body-md rounded focus:outline-none focus:ring-1 focus:ring-primary shadow-[inset_0_0_0_1px_#CBD5E1] transition-shadow"
              value={filters.type} 
              onChange={setF('type')}
            >
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div className="w-full lg:w-44">
            <label className="block font-label-md text-on-surface-variant mb-xs">Category</label>
            <select 
              className="w-full h-10 px-md bg-surface text-on-surface font-body-md rounded focus:outline-none focus:ring-1 focus:ring-primary shadow-[inset_0_0_0_1px_#CBD5E1] transition-shadow"
              value={filters.category_id} 
              onChange={setF('category_id')}
            >
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-surface-container rounded-xl shadow-sm overflow-hidden relative">
          
          {!hasLoaded && filtered.length === 0 ? (
            <div className="p-xl bg-surface min-h-[180px]" />
          ) : filtered.length === 0 ? (
             <div className="p-xl bg-surface">
              <EmptyState
                icon={hasAnyFilter ? 'filter_alt_off' : 'receipt_long'}
                title={hasAnyFilter ? 'No transactions match your filters' : 'No transactions yet'}
                hint={hasAnyFilter ? 'Try widening the date range or clearing filters.' : 'Add your first income or expense to see it here.'}
                action={
                  hasAnyFilter ? (
                    <button type="button" className="btn-outline mt-2" onClick={clearAllFilters}>
                      Clear filters
                    </button>
                  ) : (
                    <button type="button" className="btn-primary mt-2" onClick={() => setShowModal(true)}>Add Transaction</button>
                  )
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-surface border-b border-surface-variant/50">
                      <th className="py-md px-lg font-label-md text-on-surface-variant font-semibold">
                        DATE <span className="text-primary font-bold">(BS)</span>
                      </th>
                      <th className="py-md px-lg font-label-md text-on-surface-variant font-semibold">DESCRIPTION</th>
                      <th className="py-md px-lg font-label-md text-on-surface-variant font-semibold">CATEGORY</th>
                      <th className="py-md px-lg font-label-md text-on-surface-variant font-semibold">ACCOUNT</th>
                      <th className="py-md px-lg font-label-md text-on-surface-variant font-semibold text-right">AMOUNT</th>
                      <th className="py-md px-lg w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="font-body-sm text-on-surface bg-surface">
                    {visible.map((t, index) => (
                       <tr key={t.id} className={`${index % 2 !== 0 ? 'bg-surface/50' : ''} border-b border-outline-variant/25 hover:bg-surface-container-low transition-colors group`}>
                        <td className="py-sm px-lg whitespace-nowrap text-on-surface-variant font-medium">
                          {formatDate(t.transaction_date)}
                        </td>
                        <td className="py-sm px-lg">
                          <div className="font-medium text-on-surface max-w-[200px] truncate">{t.description || 'Transaction'}</div>
                        </td>
                        <td className="py-sm px-lg">
                          {t.category_name ? (
                             <span
                               className="inline-flex items-center gap-xs px-2 py-1 rounded text-xs font-medium text-on-surface"
                               style={{
                                 background: (t.category_color || '#fef08a') + '33',
                                 color: t.category_color && t.category_color !== '#3c4a42' ? t.category_color : undefined
                               }}
                             >
                              <span className="material-symbols-outlined text-[14px]">
                                {t.type === 'income' ? 'payments' : 'sell'}
                              </span> 
                              {t.category_name}
                            </span>
                          ) : (
                             <span className="text-on-surface-variant text-xs">Uncategorized</span>
                          )}
                        </td>
                        <td className="py-sm px-lg text-on-surface-variant">{t.account_name}</td>
                        <td className={`py-sm px-lg text-right font-mono-finance ${t.type === 'income' ? 'text-primary' : 'text-on-surface'}`}>
                          {t.type === 'income' ? '+' : '-'} {money(t.amount)}
                        </td>
                        <td className="py-sm px-lg text-center flex items-center justify-end gap-1">
                             <button className="text-on-surface-variant/50 hover:text-error transition-colors ml-2 cursor-pointer" title="Delete" onClick={() => requestDelete(t)}>
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="bg-surface px-4 sm:px-lg py-md border-t border-surface-variant/50 flex flex-wrap items-center justify-between gap-md">
                <div className="flex items-center gap-md">
                  <div className="relative" ref={sizeMenuRef}>
                    <button onClick={()=>setShowSizeMenu(!showSizeMenu)} className="h-8 px-3 flex items-center gap-1 bg-surface-container-low border border-outline-variant rounded-lg text-body-sm text-on-surface font-medium hover:bg-surface-container-high">
                      Show: {pageSize} <span className="material-symbols-outlined text-[18px]">expand_more</span>
                    </button>
                    {showSizeMenu && (
                      <div className="absolute bottom-10 left-0 bg-surface-container-lowest border border-outline-variant/20 rounded-xl shadow-xl py-1 w-24 z-20 text-on-surface">
                        {PAGE_SIZES.map(n=>(
                          <button key={n} onClick={()=>{setPageSize(n); setShowSizeMenu(false)}} className={`w-full text-left px-3 py-2 text-body-sm text-on-surface hover:bg-surface-container-high ${n===pageSize ? 'bg-primary-container text-on-primary-container font-semibold' : ''}`}>{n}</button>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="font-body-sm text-on-surface-variant hidden sm:inline">Showing {start + 1} to {Math.min(start + pageSize, filtered.length)} of {filtered.length} entries</span>
                </div>
                
                {totalPages > 1 && (
                  <div className="flex items-center gap-sm">
                    <button 
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-variant text-on-surface-variant transition-colors disabled:opacity-50"
                      onClick={() => setPage(safePage - 1)}
                      disabled={safePage === 1}
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    
                    {pageList(safePage, totalPages).map((p, i) => 
                      p === '…' ? (
                        <span key={`e${i}`} className="text-on-surface-variant font-body-sm px-1">...</span>
                      ) : (
                        <button 
                           key={p}
                           onClick={() => setPage(p)}
                           className={`w-8 h-8 flex items-center justify-center rounded font-body-sm transition-colors ${p === safePage ? 'bg-primary text-on-primary' : 'hover:bg-surface-variant text-on-surface'}`}
                        >
                          {p}
                        </button>
                      )
                    )}

                    <button 
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-variant text-on-surface-variant transition-colors disabled:opacity-50"
                      onClick={() => setPage(safePage + 1)}
                      disabled={safePage === totalPages}
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

        </div>
          </div>
        )}
      </div>

      {showModal && (
        <TransactionModal
          accounts={accounts}
          categories={categories}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false)
            loadTxns()
            window.dispatchEvent(new CustomEvent('selffin:refresh_data'))
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingTxn)}
        onClose={() => !deleteLoading && setDeletingTxn(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Delete Transaction?"
        message="This permanently removes the entry and updates your account balance."
        confirmText="Delete Transaction"
      >
        {deletingTxn && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <CategoryIcon
                    name={deletingTxn.category_name || (deletingTxn.type === 'income' ? 'Salary' : 'Other')}
                    type={deletingTxn.type}
                    className="w-7 h-7"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                    {deletingTxn.description?.trim() || deletingTxn.category_name || (deletingTxn.type === 'income' ? 'Income Entry' : 'Expense Entry')}
                  </p>
                  <span className="inline-block text-[11px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                    {deletingTxn.type === 'income' ? 'Income' : 'Expense'} transaction
                  </span>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg font-mono-finance font-bold text-sm whitespace-nowrap shrink-0 ${
                  deletingTxn.type === 'expense'
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {deletingTxn.type === 'expense' ? '-' : '+'} {money(deletingTxn.amount)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/75 dark:border-slate-700/75 text-xs">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Category
                </span>
                <span className="block font-medium text-slate-700 dark:text-slate-200 truncate mt-0.5">
                  {deletingTxn.category_name || 'General'}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Account
                </span>
                <span className="block font-medium text-slate-700 dark:text-slate-200 truncate mt-0.5">
                  {deletingTxn.account_name || 'Cash Wallet'}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Date (BS)
                </span>
                <span className="block font-medium text-slate-700 dark:text-slate-200 truncate mt-0.5">
                  {formatDate(deletingTxn.transaction_date)}
                </span>
              </div>
            </div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
