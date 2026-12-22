export function Alert({ tone = 'info', title, children, actions }) {
  const tones = {
    info: 'bg-surface-container text-on-surface border-outline-variant/30',
    success: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/40',
    danger: 'bg-error/10 text-error dark:text-red-400 border-error/30',
  }
  const icons = { info: 'info', success: 'check_circle', warning: 'error_outline', danger: 'cancel' }
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border p-4 ${tones[tone]}`}>
      <span aria-hidden="true" className="material-symbols-outlined text-[22px] mt-0.5">
        {icons[tone]}
      </span>
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-body-sm">{children}</div>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  )
}
