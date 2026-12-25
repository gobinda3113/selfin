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
  useFocusTrap(open, ref, onClose)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onClose])

  if (!open) return null

  const isDanger = tone === 'danger'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in"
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
        className="w-full max-w-md overflow-hidden rounded-3xl bg-surface-container-lowest dark:bg-[#1e293b] p-6 sm:p-7 shadow-2xl border border-outline-variant/30 dark:border-slate-700 text-on-surface dark:text-slate-100 transition-all animate-[fadeIn_0.18s_ease-out]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 mb-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-xs ${
              isDanger
                ? 'bg-rose-50 dark:bg-rose-500/15'
                : 'bg-amber-50 dark:bg-amber-500/15'
            }`}
          >
            {isDanger ? (
              <TrashBin3DIcon className="w-9 h-9" />
            ) : (
              <WarningBadge3DIcon className="w-9 h-9" />
            )}
          </div>

          <div className="flex-1 min-w-0 pt-0.5">
            <h3
              id="confirm-dialog-title"
              className="text-lg sm:text-xl font-bold text-on-surface dark:text-slate-100 tracking-tight leading-snug"
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-desc"
              className="text-body-sm text-on-surface-variant dark:text-slate-300 mt-1 leading-relaxed"
            >
              {message}
            </p>
          </div>
        </div>

        {/* Optional preview snippet of the item being deleted */}
        {children && (
          <div className="my-4 p-3.5 rounded-2xl bg-surface-container-low/70 dark:bg-slate-800/80 border border-outline-variant/30 dark:border-slate-700/70 text-body-sm">
            {children}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/20 dark:border-slate-700/60">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-outline-variant/40 hover:bg-surface-container dark:hover:bg-slate-800 text-on-surface dark:text-slate-200 text-label-md font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-5 py-2 rounded-xl text-label-md font-semibold shadow-md transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
              isDanger
                ? 'bg-error text-on-error hover:bg-error/90 hover:shadow-lg'
                : 'bg-primary text-on-primary hover:bg-primary/90'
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
      </div>
    </div>,
    document.body
  )
}
