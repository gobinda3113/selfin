export function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-10 text-on-surface-variant ${className}`}>
      <span
        aria-hidden="true"
        className="inline-block h-6 w-6 animate-spin rounded-full border-[3px] border-primary/25 border-t-primary"
      />
      <span className="text-body-sm">{label}</span>
    </div>
  )
}

export function SkeletonRows({ rows = 6, cols = 5 }) {
  return (
    <div role="status" aria-label="Loading data">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-4 border-b border-outline-variant/50">
          {Array.from({ length: cols }).map((_, j) => (
            <div
              key={j}
              className="h-4 flex-1 animate-pulse rounded bg-surface-container"
              style={{ maxWidth: j === 0 ? '90px' : undefined }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
