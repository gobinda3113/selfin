/**
 * Bikram Sambat (BS) Calendar Converter Utility (Nepal Edition)
 * Powered by nepali-date-converter for official Panchanga day-mapping accuracy.
 */
import NepaliDatePkg from 'nepali-date-converter'
import { toLocalISO, todayISO } from './format'

const NepaliDate = typeof NepaliDatePkg === 'function' ? NepaliDatePkg : (NepaliDatePkg.default || NepaliDatePkg)

export const BS_MONTHS_EN = [
  'Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Ashwin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'
]

export const BS_MONTHS_NP = [
  'बैशाख', 'जेठ', 'असार', 'श्रावण', 'भाद्र', 'आश्विन',
  'कार्तिक', 'मंसिर', 'पौष', 'माघ', 'फाल्गुन', 'चैत्र'
]

const NP_NUMERALS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

export function toNepaliDigits(num) {
  return String(num).replace(/[0-9]/g, (d) => NP_NUMERALS[Number(d)])
}

/**
 * Converts AD date string (YYYY-MM-DD) to Bikram Sambat object
 */
export function adToBs(adDateStr) {
  if (!adDateStr) return null
  try {
    const [y, m, d] = adDateStr.slice(0, 10).split('-').map(Number)
    const jsDate = new Date(y, m - 1, d)
    if (isNaN(jsDate.getTime())) return null

    const nepali = new NepaliDate(jsDate)
    const bsYear = nepali.getYear()
    const bsMonthIndex = nepali.getMonth() // 0 to 11
    const bsDay = nepali.getDate()

    const monthName = BS_MONTHS_EN[bsMonthIndex] || nepali.format('MMMM')
    const monthNameNp = BS_MONTHS_NP[bsMonthIndex] || ''

    return {
      year: bsYear,
      month: bsMonthIndex + 1,
      day: bsDay,
      monthName,
      monthNameNp,
      formatted: `${bsYear} ${monthName} ${String(bsDay).padStart(2, '0')}`,
      nepaliStr: `${toNepaliDigits(bsYear)} ${monthNameNp} ${toNepaliDigits(bsDay)}`,
    }
  } catch {
    return null
  }
}

/**
 * Formats an AD date string into either AD or BS based on preference
 */
export function formatDate(adDateStr, mode = 'AD', locale = 'en') {
  if (!adDateStr) return '—'
  if (mode === 'BS') {
    const bs = adToBs(adDateStr)
    if (!bs) return adDateStr
    return locale === 'np' ? bs.nepaliStr : bs.formatted
  }
  const [y, m, d] = adDateStr.slice(0, 10).split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  if (!isNaN(dt.getTime())) {
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  return adDateStr.slice(0, 10)
}

/**
 * Direct AD to BS formatted string converter
 */
export function formatADtoBS(adDateStr, locale = 'en') {
  return formatDate(adDateStr, 'BS', locale)
}

/**
 * Calculates start of the Bikram Sambat month in AD ISO format (YYYY-MM-DD)
 */
export function bsMonthStartISO(adDateStr = '') {
  const base = adDateStr ? adDateStr.slice(0, 10) : todayISO()
  const bs = adToBs(base)
  if (!bs) return base
  try {
    const firstDayBs = new NepaliDate(bs.year, bs.month - 1, 1)
    const jsDate = firstDayBs.toJsDate()
    return toLocalISO(jsDate)
  } catch {
    return base
  }
}

/**
 * Calculates start of the Bikram Sambat year (Baisakh 1) in AD ISO format (YYYY-MM-DD)
 */
export function bsYearStartISO(adDateStr = '') {
  const base = adDateStr ? adDateStr.slice(0, 10) : todayISO()
  const bs = adToBs(base)
  if (!bs) return base
  try {
    const firstDayYear = new NepaliDate(bs.year, 0, 1)
    const jsDate = firstDayYear.toJsDate()
    return toLocalISO(jsDate)
  } catch {
    return base
  }
}

/**
 * Calculates start and end boundaries of the Bikram Sambat month in AD ISO format (YYYY-MM-DD)
 */
export function getBsMonthRange(adDateStr = '') {
  const base = adDateStr ? adDateStr.slice(0, 10) : todayISO()
  const bs = adToBs(base)
  if (!bs) {
    const y = base.slice(0, 4)
    const m = base.slice(5, 7)
    return {
      bsYear: 2083,
      bsMonth: 1,
      monthName: 'Baisakh',
      monthNameNp: 'बैशाख',
      startDate: `${y}-${m}-01`,
      endDate: `${y}-${m}-28`,
      formattedRange: `${y}-${m}`,
    }
  }
  try {
    const startBs = new NepaliDate(bs.year, bs.month - 1, 1)
    const nextBs = new NepaliDate(bs.year, bs.month, 1)
    const endJsDate = new Date(nextBs.toJsDate().getTime() - 86400000)
    const startDate = toLocalISO(startBs.toJsDate())
    const endDate = toLocalISO(endJsDate)

    return {
      bsYear: bs.year,
      bsMonth: bs.month,
      monthName: bs.monthName,
      monthNameNp: bs.monthNameNp,
      startDate,
      endDate,
      formattedRange: `${bs.monthName} ${bs.year} (${startDate} to ${endDate})`,
    }
  } catch {
    return {
      bsYear: bs.year,
      bsMonth: bs.month,
      monthName: bs.monthName,
      monthNameNp: bs.monthNameNp,
      startDate: base,
      endDate: base,
      formattedRange: `${bs.monthName} ${bs.year}`,
    }
  }
}

/**
 * Shifts an AD date by N Bikram Sambat months and returns the new mid-month AD ISO string
 */
export function shiftBsMonth(adDateStr = '', step = 1) {
  const base = adDateStr ? adDateStr.slice(0, 10) : todayISO()
  try {
    const [y, m, d] = base.slice(0, 10).split('-').map(Number)
    const jsDate = new Date(y, m - 1, d)
    const bs = new NepaliDate(jsDate)
    const target = new NepaliDate(bs.getYear(), bs.getMonth() + step, 15)
    return toLocalISO(target.toJsDate())
  } catch {
    return base
  }
}
