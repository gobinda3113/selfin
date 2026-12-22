import { useId } from 'react'

export function ProgressBar({ value, max, label, showValues = false }) {
  const id = useId()
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const state = pct > 100 ? 'over' : pct >= 80 ? 'warn' : 'ok'
  const barColor =
    state === 'over' ? 'bg-danger' : state === 'warn' ? 'bg-warning' : 'bg-primary-container'
  return (
    <div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-surface-high"
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-labelledby={label ? id : undefined}
        aria-label={label ? undefined : 'Budget usage'}
      >
        <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      {showValues && (
        <p id={id} className="mt-1.5 text-body-sm text-on-surface-variant">
          <span className="money">{Math.round(pct)}%</span> of budget used
        </p>
      )}
    </div>
  )
}
