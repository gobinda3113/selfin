import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../../hooks/ui'

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  const ref = useRef(null)
  useFocusTrap(open, ref, onClose)

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
      onMouseDown={onClose}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-2xl bg-surface-container-lowest dark:bg-[#1e293b] p-6 shadow-2xl border border-outline-variant/30 dark:border-slate-700 text-on-surface dark:text-slate-100 transition-colors`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="modal-title" className="text-headline-sm font-bold text-on-surface dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}
