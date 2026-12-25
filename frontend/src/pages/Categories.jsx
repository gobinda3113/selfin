import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { usePageTitle } from '../hooks/ui'
import { Spinner } from '../components/ui/Feedback'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { CategoryIcon } from '../components/AppIcons'

export default function Categories({ embedded = false, onCategoryChange } = {}) {
  usePageTitle(embedded ? undefined : 'Categories')
  const [categories, setCategories] = useState(null)
  const [form, setForm] = useState({ name: '', type: 'expense', color: '#006c49' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const addBusyRef = useRef(false)
  const deleteBusyRef = useRef(false)

  const load = () =>
    api.get('/categories.php')
      .then((r) => {
        setCategories(r.data.categories)
        onCategoryChange?.(r.data.categories)
      })
      .catch((err) => setError(err.message))
  useEffect(() => { load() }, [])

  const add = async (e) => {
    e.preventDefault()
    if (addBusyRef.current) return
    const name = form.name.trim()
    if (name.length < 2) return setError('Category name needs at least 2 characters.')
    addBusyRef.current = true
    setSaving(true)
    setError('')
    try {
      await api.post('/categories.php', { ...form, name })
      setForm((f) => ({ ...f, name: '' }))
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      addBusyRef.current = false
      setSaving(false)
    }
  }

  const [deletingCat, setDeletingCat] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const requestDelete = (c) => {
    setDeletingCat(c)
  }

  const confirmDelete = async () => {
    if (!deletingCat || deleteBusyRef.current) return
    deleteBusyRef.current = true
    setDeleteLoading(true)
    try {
      await api.delete(`/categories.php?id=${deletingCat.id}`)
      setDeletingCat(null)
      load()
      onCategoryChange?.()
    } catch (err) {
      setError(err.message)
    } finally {
      deleteBusyRef.current = false
      setDeleteLoading(false)
    }
  }

  const groups = [
    { title: 'Expense Categories', type: 'expense', icon: 'north_east' },
    { title: 'Income Categories', type: 'income', icon: 'south_west' },
  ]

  const body = (
    <div className="flex flex-col gap-2xl">
      {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}

        {/* Add Category Form */}
        <section className="bg-surface-container rounded-xl p-lg shadow-sm">
          <h2 className="font-headline-sm mb-md text-on-surface">Add New Category</h2>
          <form onSubmit={add} noValidate className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-end gap-md" aria-label="Add a new category">
            <div className="sm:col-span-2 lg:flex-1 w-full">
              <label htmlFor="c-name" className="block font-label-md text-on-surface-variant mb-xs">Category Name</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">label</span>
                <input
                  id="c-name"
                  className="w-full h-10 pl-2xl pr-md bg-surface text-on-surface font-body-md rounded focus:outline-none focus:ring-1 focus:ring-primary shadow-[inset_0_0_0_1px_#CBD5E1] transition-shadow"
                  placeholder="e.g. Gym & Fitness"
                  maxLength={40}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
            </div>
            <div className="w-full lg:w-44">
              <label htmlFor="c-type" className="block font-label-md text-on-surface-variant mb-xs">Type</label>
              <select 
                id="c-type" 
                className="w-full h-10 px-md bg-surface text-on-surface font-body-md rounded focus:outline-none focus:ring-1 focus:ring-primary shadow-[inset_0_0_0_1px_#CBD5E1] transition-shadow" 
                value={form.type} 
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="w-full lg:w-28">
              <label htmlFor="c-color" className="block font-label-md text-on-surface-variant mb-xs">Color</label>
              <input
                id="c-color"
                type="color"
                className="w-full h-10 cursor-pointer rounded border border-outline-variant bg-surface p-1 shadow-[inset_0_0_0_1px_#CBD5E1]"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
              />
            </div>
            <button type="submit" className="sm:col-span-2 h-10 px-lg w-full lg:w-auto flex items-center justify-center gap-sm bg-primary font-label-md text-on-primary hover:bg-primary-fixed-dim hover:text-on-primary-fixed transition-colors shadow-sm rounded whitespace-nowrap" disabled={saving}>
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">add</span>
              ADD CATEGORY
            </button>
          </form>
        </section>

        {/* Categories List */}
        {categories === null ? (
           <div className="p-xl bg-surface-container-lowest rounded-xl"><Spinner label="Loading categories…" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
            {groups.map((g) => {
              const list = categories.filter((c) => c.type === g.type)
              return (
                <section key={g.type} aria-labelledby={`cat-${g.type}`} className="flex flex-col gap-md">
                  <h2 id={`cat-${g.type}`} className="font-headline-md text-on-surface flex items-center gap-sm">
                    <span className="material-symbols-outlined text-[24px]" style={{fontVariationSettings: "'FILL' 1"}}>{g.icon}</span>
                    {g.title}
                  </h2>
                  {list.length === 0 ? (
                    <div className="bg-surface-container-lowest rounded-xl p-lg shadow-sm">
                      <EmptyState icon="style" title={`No ${g.type} categories yet`} hint="Add one using the form above." />
                    </div>
                  ) : (
                    <ul className="grid grid-cols-1 xl:grid-cols-2 gap-sm">
                      {list.map((c) => (
                        <li key={c.id}>
                          <div className="bg-surface-container-lowest rounded-lg p-sm shadow-sm flex items-center justify-between gap-sm group hover:shadow-md transition-all border border-transparent hover:border-outline-variant/30">
                            <div className="flex items-center gap-md min-w-0 flex-1">
                              <span
                                aria-hidden="true"
                                className="relative w-10 h-10 shrink-0 flex items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                                style={{ background: c.color + '1a', boxShadow: `inset 0 0 0 1px ${c.color}38` }}
                              >
                                <CategoryIcon name={c.name} type={c.type} className="w-8 h-8 shrink-0" />
                                <span
                                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface-container-lowest dark:ring-slate-900"
                                  style={{ background: c.color }}
                                />
                              </span>
                              <span className="font-body-md font-medium text-on-surface truncate min-w-0">{c.name}</span>
                            </div>
                            <button
                              type="button"
                              className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant/50 hover:text-error hover:bg-error/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                              aria-label={`Delete category ${c.name}`}
                              title={`Delete ${c.name}`}
                              onClick={() => requestDelete(c)}
                            >
                              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deletingCat)}
          onClose={() => !deleteLoading && setDeletingCat(null)}
          onConfirm={confirmDelete}
          loading={deleteLoading}
          title="Delete Category?"
          message={`Are you sure you want to delete "${deletingCat?.name}"? Past transactions will retain their historical amounts and become "Uncategorized".`}
          confirmText="Delete Category"
        >
          {deletingCat && (
            <div className="flex items-center gap-3">
              <span
                className="relative w-10 h-10 flex items-center justify-center rounded-xl shrink-0"
                style={{ background: deletingCat.color + '1a', boxShadow: `inset 0 0 0 1px ${deletingCat.color}38` }}
              >
                <CategoryIcon name={deletingCat.name} type={deletingCat.type} className="w-8 h-8 shrink-0" />
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface-container-lowest dark:ring-slate-900"
                  style={{ background: deletingCat.color }}
                />
              </span>
              <div>
                <p className="font-semibold text-on-surface dark:text-slate-100">{deletingCat.name}</p>
                <span className="text-[12px] text-on-surface-variant dark:text-slate-400 capitalize">{deletingCat.type} category</span>
              </div>
            </div>
          )}
        </ConfirmDialog>
      </div>
  )

  if (embedded) return body

  return (
    <div className="flex flex-col w-full px-4 sm:px-lg">
      <div className="max-w-container-max mx-auto w-full pt-xl md:pt-2xl flex flex-col gap-2xl mb-3xl">
        <header className="flex flex-col gap-sm">
          <h1 className="font-display-lg text-on-background">Categories</h1>
          <p className="font-body-lg text-on-surface-variant max-w-2xl">Organize where your money comes from and where it goes.</p>
        </header>
        {body}
      </div>
    </div>
  )
}
