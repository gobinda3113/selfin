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

export const BS_MIN_YEAR = 2000
export const BS_MAX_YEAR = 2090

/**
 * Formats an AD date string into Bikram Sambat (BS)
 */
export function formatDate(adDateStr, _mode = 'BS', locale = 'en') {
  if (!adDateStr) return '—'
  const bs = adToBs(adDateStr)
  if (!bs) return adDateStr
  return locale === 'np' ? bs.nepaliStr : bs.formatted
}

/**
 * Direct AD to BS formatted string converter
 */
export function formatADtoBS(adDateStr, locale = 'en') {
  return formatDate(adDateStr, 'BS', locale)
}

/**
 * Returns total days in a given Bikram Sambat month (1-indexed bsMonth)
 */
export function getBsDaysInMonth(bsYear, bsMonth) {
  try {
    const start = new NepaliDate(bsYear, bsMonth - 1, 1).toJsDate()
    const nextY = bsMonth === 12 ? bsYear + 1 : bsYear
    const nextM = bsMonth === 12 ? 0 : bsMonth
    const next = new NepaliDate(nextY, nextM, 1).toJsDate()
    const diff = Math.round((next.getTime() - start.getTime()) / 86400000)
    return diff >= 28 && diff <= 32 ? diff : 30
  } catch {
    return 30
  }
}

/**
 * Converts Bikram Sambat (year, 1-indexed month, day) to AD ISO string (YYYY-MM-DD)
 */
export function bsToAdISO(bsYear, bsMonth, bsDay) {
  try {
    const maxDay = getBsDaysInMonth(bsYear, bsMonth)
    const clampedDay = Math.max(1, Math.min(Number(bsDay) || 1, maxDay))
    const nd = new NepaliDate(bsYear, bsMonth - 1, clampedDay)
    return toLocalISO(nd.toJsDate())
  } catch {
    return todayISO()
  }
}

/**
 * Calendar metadata for a Bikram Sambat month
 */
export function getBsMonthCalendar(bsYear, bsMonth) {
  const daysCount = getBsDaysInMonth(bsYear, bsMonth)
  let startWeekday = 0
  try {
    startWeekday = new NepaliDate(bsYear, bsMonth - 1, 1).toJsDate().getDay()
  } catch {
    startWeekday = 0
  }
  return {
    bsYear,
    bsMonth,
    monthName: BS_MONTHS_EN[bsMonth - 1] || '',
    startWeekday,
    daysCount,
  }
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
      formattedRange: 'Baisakh 2083',
    }
  }
  try {
    const startBs = new NepaliDate(bs.year, bs.month - 1, 1)
    const nextY = bs.month === 12 ? bs.year + 1 : bs.year
    const nextM = bs.month === 12 ? 0 : bs.month
    const nextBs = new NepaliDate(nextY, nextM, 1)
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
      formattedRange: `${bs.monthName} ${bs.year}`,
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
    const totalMonths = bs.getYear() * 12 + bs.getMonth() + step
    const targetYear = Math.floor(totalMonths / 12)
    const targetMonth = ((totalMonths % 12) + 12) % 12
    const target = new NepaliDate(targetYear, targetMonth, 15)
    return toLocalISO(target.toJsDate())
  } catch {
    return base
  }
}
