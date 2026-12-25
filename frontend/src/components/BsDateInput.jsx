import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  BS_MONTHS_EN,
  adToBs,
  bsToAdISO,
  getBsMonthCalendar,
} from '../lib/nepaliDate'
import { todayISO } from '../lib/format'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export default function BsDateInput({
  id,
  value = '',
  onChange,
  min = '',
  max = '',
  placeholder = 'Select BS Date',
  allowEmpty = false,
  disabled = false,
  className = '',
  ariaLabel = 'Bikram Sambat date picker',
}) {
  const triggerRef = useRef(null)
  const popoverRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 288 })

  const todayStr = todayISO()
  const parsedValue = useMemo(() => adToBs(value), [value])
  const parsedToday = useMemo(() => adToBs(todayStr), [todayStr])

  const initialBs = parsedValue || parsedToday || { year: 2083, month: 1, day: 1 }
  const [viewYear, setViewYear] = useState(initialBs.year)
  const [viewMonth, setViewMonth] = useState(initialBs.month)

  useEffect(() => {
    if (open) {
      const target = parsedValue || parsedToday || { year: 2083, month: 1 }
      setViewYear(target.year)
      setViewMonth(target.month)
    }
  }, [open, parsedValue, parsedToday])

  useEffect(() => {
    if (!open || !triggerRef.current) return
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const popW = Math.max(280, Math.min(312, window.innerWidth - 16))
      const popH = 330
      const spaceBelow = window.innerHeight - rect.bottom
      const top =
        spaceBelow >= popH || spaceBelow >= rect.top
          ? Math.min(rect.bottom + 6, window.innerHeight - popH - 8)
          : Math.max(8, rect.top - popH - 6)
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - popW - 8))
      setPos({ top, left, width: popW })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return
      }
      setOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKey, true)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKey, true)
    }
  }, [open])

  const calendar = useMemo(
    () => getBsMonthCalendar(viewYear, viewMonth),
    [viewYear, viewMonth]
  )

  const years = useMemo(() => {
    const start = Math.min(BS_MIN_YEAR, viewYear - 5)
    const end = Math.max(BS_MAX_YEAR, viewYear + 2)
    const arr = []
    for (let y = start; y <= end; y++) arr.push(y)
    return arr
  }, [viewYear])

  const shiftMonth = (delta) => {
    const total = viewYear * 12 + (viewMonth - 1) + delta
    const ny = Math.floor(total / 12)
    const nm = ((total % 12) + 12) % 12 + 1
    if (ny >= BS_MIN_YEAR && ny <= BS_MAX_YEAR) {
      setViewYear(ny)
      setViewMonth(nm)
    }
  }

  const isDisabledDay = (isoDate) => {
    if (min && isoDate < min) return true
    if (max && isoDate > max) return true
    return false
  }

  const handleSelectDay = (day) => {
    const iso = bsToAdISO(viewYear, viewMonth, day)
    if (isDisabledDay(iso)) return
    onChange?.(iso)
    setOpen(false)
  }

  const canSelectToday = !isDisabledDay(todayStr)

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex items-center justify-between gap-2 w-full text-left rounded-lg border border-outline-variant/60 dark:border-slate-700 bg-surface-container-lowest dark:bg-slate-800 px-3 text-on-surface dark:text-slate-100 hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors cursor-pointer disabled:opacity-50 ${className || 'h-10 text-body-sm'}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0">
            calendar_month
          </span>
          <span className={`truncate ${parsedValue ? 'font-medium text-on-surface' : 'text-on-surface-variant'}`}>
            {parsedValue ? parsedValue.formatted : placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {allowEmpty && value && (
            <span
              role="button"
              tabIndex={-1}
              title="Clear date"
              onClick={(e) => {
                e.stopPropagation()
                onChange?.('')
              }}
              className="p-0.5 rounded hover:bg-surface-container-high dark:hover:bg-slate-700 text-on-surface-variant hover:text-error leading-none"
            >
              <span className="material-symbols-outlined text-[15px]">close</span>
            </span>
          )}
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
            {open ? 'expand_less' : 'expand_more'}
          </span>
        </span>
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            onMouseDown={(e) => e.stopPropagation()}
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            className="fixed z-[70] rounded-2xl border border-outline-variant/40 dark:border-slate-700 bg-surface-container-lowest dark:bg-[#1e293b] p-3.5 shadow-2xl text-on-surface dark:text-slate-100 animate-fade-in select-none"
          >
            {/* Header Navigation */}
            <div className="flex items-center justify-between gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high dark:hover:bg-slate-700 text-on-surface-variant hover:text-primary cursor-pointer"
                aria-label="Previous BS month"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>

              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <select
                  aria-label="Bikram Sambat Month"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="flex-1 min-w-0 h-8 rounded-lg border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 px-1.5 text-xs font-semibold text-on-surface"
                >
                  {BS_MONTHS_EN.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Bikram Sambat Year"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="w-[74px] h-8 rounded-lg border border-outline-variant/50 dark:border-slate-600 bg-surface dark:bg-slate-900 px-1.5 text-xs font-semibold text-on-surface"
                >
                  {years.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high dark:hover:bg-slate-700 text-on-surface-variant hover:text-primary cursor-pointer"
                aria-label="Next BS month"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-[11px] font-bold text-on-surface-variant py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Day Cells */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: calendar.startWeekday }).map((_, i) => (
                <div key={`blank-${i}`} className="h-8" />
              ))}
              {Array.from({ length: calendar.daysCount }).map((_, idx) => {
                const day = idx + 1
                const cellIso = bsToAdISO(viewYear, viewMonth, day)
                const isSelected = Boolean(
                  parsedValue &&
                    parsedValue.year === viewYear &&
                    parsedValue.month === viewMonth &&
                    parsedValue.day === day
                )
                const isToday = Boolean(
                  parsedToday &&
                    parsedToday.year === viewYear &&
                    parsedToday.month === viewMonth &&
                    parsedToday.day === day
                )
                const isDisabled = isDisabledDay(cellIso)

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectDay(day)}
                    className={`h-8 w-full rounded-lg text-xs font-medium transition-colors flex items-center justify-center ${
                      isSelected
                        ? 'bg-primary text-on-primary font-bold shadow-xs'
                        : isDisabled
                        ? 'text-on-surface-variant/30 cursor-not-allowed'
                        : isToday
                        ? 'ring-1 ring-primary text-primary font-bold hover:bg-primary/10 cursor-pointer'
                        : 'text-on-surface hover:bg-surface-container-high dark:hover:bg-slate-700 cursor-pointer'
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>

            {/* Footer Shortcuts */}
            <div className="mt-3 pt-2.5 border-t border-outline-variant/30 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                disabled={!canSelectToday}
                onClick={() => {
                  onChange?.(todayStr)
                  setOpen(false)
                }}
                className="px-2.5 py-1 rounded-lg font-semibold text-primary hover:bg-primary/10 disabled:opacity-40 cursor-pointer"
              >
                Today ({parsedToday ? `${parsedToday.monthName} ${parsedToday.day}` : 'BS'})
              </button>
              <div className="flex items-center gap-1">
                {allowEmpty && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.('')
                      setOpen(false)
                    }}
                    className="px-2.5 py-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-2.5 py-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high dark:hover:bg-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
