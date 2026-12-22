export function EmptyState({ icon = 'inbox', title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <span aria-hidden="true" className="material-symbols-outlined text-[44px] text-outline">
        {icon}
      </span>
      <p className="font-semibold text-on-surface">{title}</p>
      {hint && <p className="text-body-sm text-on-surface-variant max-w-sm">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
