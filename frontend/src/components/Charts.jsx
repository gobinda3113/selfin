import { useMemo, useState } from 'react'
import { money } from '../lib/format'

function formatAxisTick(value) {
  if (value === 0) return '0'
  if (value >= 1000000) {
    const m = value / 1000000
    return Number.isInteger(m) ? `${m}M` : `${m.toFixed(1)}M`
  }
  if (value >= 1000) {
    const k = value / 1000
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`
  }
  return String(Math.round(value))
}

function niceCeiling(maxVal) {
  if (!maxVal || maxVal <= 0) return 40000
  const exp = Math.pow(10, Math.floor(Math.log10(maxVal)))
  const norm = maxVal / exp
  let step
  if (norm <= 1) step = 1
  else if (norm <= 2) step = 2
  else if (norm <= 4) step = 4
  else if (norm <= 5) step = 5
  else if (norm <= 8) step = 8
  else step = 10
  return Math.max(400, step * exp)
}

export function DonutChart({
  data = [],
  colors = ['#006c49', '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'],
  centerTop = 'NPR 0.00',
  centerBottom = 'Total Spent',
  emptyTitle = 'NPR 0.00',
  emptySubtitle = 'No spending recorded yet',
  size = 188,
  strokeWidth = 22,
  formatValue = (v) => money(v),
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const items = useMemo(() => {
    return (data || []).filter((d) => Number(d.value) > 0)
  }, [data])

  const total = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.value || 0), 0),
    [items]
  )

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const cx = size / 2
  const cy = size / 2

  const segments = useMemo(() => {
    if (total <= 0) return []
    let cumulative = 0
    return items.map((item, idx) => {
      const val = Number(item.value || 0)
      const pct = (val / total) * 100
      const dashLen = (val / total) * circumference
      const dashOffset = -(cumulative / total) * circumference
      cumulative += val
      return {
        ...item,
        idx,
        value: val,
        pct,
        color: colors[idx % colors.length],
        dashLen,
        dashOffset,
      }
    })
  }, [items, total, circumference, colors])

  const hovered = hoveredIdx !== null ? segments[hoveredIdx] : null

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible">
          {segments.length === 0 ? (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-slate-200 dark:text-slate-700"
            />
          ) : (
            segments.map((seg) => {
              const isHovered = hoveredIdx === seg.idx
              const gap = segments.length > 1 ? Math.min(3, seg.dashLen * 0.25) : 0
              return (
                <circle
                  key={`${seg.name}-${seg.idx}`}
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(0, seg.dashLen - gap)} ${circumference}`}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  className="transition-opacity duration-150 cursor-pointer"
                  opacity={hoveredIdx !== null && !isHovered ? 0.45 : 1}
                  onMouseEnter={() => setHoveredIdx(seg.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              )
            })
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-5 text-center">
          {segments.length === 0 ? (
            <>
              <span className="font-headline-sm font-bold text-on-surface leading-tight">{emptyTitle}</span>
              <span className="text-[11px] text-on-surface-variant mt-0.5 leading-snug max-w-[110px]">
                {emptySubtitle}
              </span>
            </>
          ) : hovered ? (
            <>
              <span className="font-headline-sm font-bold text-on-surface leading-tight">
                {Math.round(hovered.pct)}%
              </span>
              <span className="text-[11px] text-on-surface-variant mt-0.5 truncate max-w-[110px]">
                {hovered.name}
              </span>
            </>
          ) : (
            <>
              <span className="font-headline-md font-bold text-on-surface leading-tight">{centerTop}</span>
              <span className="text-[11px] text-on-surface-variant mt-0.5">{centerBottom}</span>
            </>
          )}
        </div>
      </div>

      {segments.length > 0 && (
        <div className="h-8 mt-2 flex items-center justify-center pointer-events-none">
          <div
            className={`px-3 py-1 rounded-full bg-surface-container text-on-surface text-xs font-medium shadow-xs border border-outline-variant/30 whitespace-nowrap transition-opacity duration-150 ${
              hovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {hovered ? (
              <>
                {hovered.name}: <span className="font-bold font-mono-finance">{formatValue(hovered.value)}</span>
              </>
            ) : (
              '\u00A0'
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function IncomeExpenseBarChart({
  income = 0,
  expense = 0,
  formatValue = (v) => money(v),
}) {
  const [hoveredKey, setHoveredKey] = useState(null)

  const incVal = Math.max(0, Number(income) || 0)
  const expVal = Math.max(0, Number(expense) || 0)
  const ceiling = niceCeiling(Math.max(incVal, expVal))
  const ticks = [ceiling, ceiling * 0.75, ceiling * 0.5, ceiling * 0.25, 0]

  const incPct = Math.min(100, (incVal / ceiling) * 100)
  const expPct = Math.min(100, (expVal / ceiling) * 100)

  const bars = [
    {
      key: 'income',
      label: 'Income',
      value: incVal,
      pct: incPct,
      barClass: 'bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-500',
    },
    {
      key: 'expense',
      label: 'Expense',
      value: expVal,
      pct: expPct,
      barClass: 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500',
    },
  ]

  return (
    <div className="flex flex-col w-full h-full justify-between select-none">
      <div className="relative flex-1 flex min-h-[176px] pt-2 pb-1">
        {/* Y-Axis Labels */}
        <div className="flex flex-col justify-between pr-3 text-[11px] font-mono-finance text-on-surface-variant text-right w-11 shrink-0 pb-6">
          {ticks.map((t, i) => (
            <span key={i} className="leading-none">
              {formatAxisTick(t)}
            </span>
          ))}
        </div>

        {/* Plot Grid + Bars */}
        <div className="relative flex-1 flex flex-col">
          <div className="relative flex-1 flex items-end justify-around border-b border-outline-variant/40 px-4">
            {/* Horizontal dashed gridlines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
              {ticks.map((_, i) => (
                <div
                  key={i}
                  className={`w-full ${i < ticks.length - 1 ? 'border-t border-dashed border-outline-variant/30' : ''}`}
                />
              ))}
            </div>

            {/* Income & Expense Columns */}
            {bars.map((b) => {
              const isHovered = hoveredKey === b.key
              const heightStyle =
                b.value === 0 ? '3px' : `${Math.max(4, b.pct)}%`
              return (
                <div
                  key={b.key}
                  className="relative z-10 h-full flex flex-col items-center justify-end w-16 group cursor-pointer"
                  onMouseEnter={() => setHoveredKey(b.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                >
                  {isHovered && (
                    <div className="absolute -top-7 whitespace-nowrap px-2 py-0.5 rounded-md bg-inverse-surface text-inverse-on-surface text-[11px] font-mono-finance font-semibold shadow-sm z-20 pointer-events-none">
                      {formatValue(b.value)}
                    </div>
                  )}
                  <div
                    className={`w-4 sm:w-5 rounded-t-md transition-all duration-500 ${b.barClass} ${
                      b.value === 0 ? 'opacity-65' : ''
                    }`}
                    style={{ height: heightStyle }}
                  />
                </div>
              )
            })}
          </div>

          {/* X-Axis Labels */}
          <div className="flex justify-around px-4 pt-2 text-xs text-on-surface-variant font-medium h-6">
            {bars.map((b) => (
              <span key={b.key} className="w-16 text-center">
                {b.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
