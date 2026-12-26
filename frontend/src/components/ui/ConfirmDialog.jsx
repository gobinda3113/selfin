import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../../hooks/ui'
import { TrashBin3DIcon, WarningBadge3DIcon } from '../AppIcons'

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Delete Item?',
  message = 'Are you sure you want to delete this? This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  tone = 'danger', // 'danger' | 'warning' | 'primary'
  loading = false,
  children = null,
}) {
  const ref = useRef(null)
  useFocusTrap(open, ref, () => {
    if (!loading) onClose?.()
  })

  // Freeze page scroll completely while open so background content never shifts or scrolls
  useEffect(() => {
    if (!open) return undefined
    const html = document.documentElement
    const body = document.body
    const scrollY = window.scrollY || html.scrollTop || 0
    const scrollbarWidth = window.innerWidth - html.clientWidth

    const prevHtmlOverflow = html.style.overflow
    const prevBodyOverflow = body.style.overflow
    const prevBodyPosition = body.style.position
    const prevBodyTop = body.style.top
    const prevBodyLeft = body.style.left
    const prevBodyRight = body.style.right
    const prevBodyWidth = body.style.width
    const prevBodyPaddingRight = body.style.paddingRight

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`
    }

    return () => {
      html.style.overflow = prevHtmlOverflow
      body.style.overflow = prevBodyOverflow
      body.style.position = prevBodyPosition
      body.style.top = prevBodyTop
      body.style.left = prevBodyLeft
      body.style.right = prevBodyRight
      body.style.width = prevBodyWidth
      body.style.paddingRight = prevBodyPaddingRight
      window.scrollTo(0, scrollY)
    }
  }, [open])

  if (!open) return null

  const isDanger = tone === 'danger'

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 backdrop-blur-md p-4 sm:p-6 overscroll-none touch-none animate-fade-in"
      onMouseDown={(e) => {
        if (!loading && e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="relative w-full max-w-[430px] max-h-[90dvh] overflow-y-auto overscroll-contain touch-auto rounded-2xl bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-[0_24px_64px_-12px_rgba(15,23,42,0.3)] border border-slate-200/80 dark:border-slate-700/80 text-on-surface dark:text-slate-100 transition-all animate-[fadeIn_0.16s_ease-out]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center pt-1">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-xs ring-1 ${
              isDanger
                ? 'bg-rose-50 dark:bg-rose-500/15 ring-rose-200/75 dark:ring-rose-500/30'
                : 'bg-amber-50 dark:bg-amber-500/15 ring-amber-200/75 dark:ring-amber-500/30'
            }`}
          >
            {isDanger ? (
              <TrashBin3DIcon className="w-11 h-11" />
            ) : (
              <WarningBadge3DIcon className="w-11 h-11" />
            )}
          </div>

          <h3
            id="confirm-dialog-title"
            className="mt-4 text-xl font-bold text-on-surface dark:text-slate-100 tracking-tight leading-snug"
          >
            {title}
          </h3>
          <p
            id="confirm-dialog-desc"
            className="mt-2 text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed max-w-sm"
          >
            {message}
          </p>
        </div>

        {/* Clean summary preview card of the item being deleted */}
        {children && (
          <div className="mt-5 rounded-xl bg-slate-50/90 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/80 px-4 py-3.5 text-sm text-left">
            {children}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`h-11 px-4 rounded-xl text-sm font-semibold text-white shadow-sm transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700 active:scale-[0.99]'
                : 'bg-primary hover:bg-primary/90 active:scale-[0.99]'
            }`}
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined text-[18px] animate-spin">
                  progress_activity
                </span>
                <span>Deleting…</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">
                  {isDanger ? 'delete' : 'check'}
                </span>
                <span>{confirmText}</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
    </div>,
    document.body
  )
}
