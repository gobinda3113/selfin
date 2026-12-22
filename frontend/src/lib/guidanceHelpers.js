// Beginner-friendly helper functions for Financial Guidance calculations (Nepal Edition)

export const GUIDANCE_STORAGE_KEY = 'selffin_financial_guidance'

export const GUIDANCE_STEPS = [
  { key: 'income', label: 'Monthly Fixed Earning', placeholder: 'e.g. 60000', icon: 'payments', desc: 'Net take-home salary or steady monthly income.' },
  { key: 'emi', label: 'EMI & Loan Payments', placeholder: 'e.g. 8000', icon: 'credit_card', desc: 'Home, vehicle, education, or personal loan EMIs.' },
  { key: 'rent', label: 'Rent & Accommodation', placeholder: 'e.g. 12000', icon: 'home', desc: 'Monthly rent, society maintenance, or housing bills.' },
  { key: 'food', label: 'Food & Groceries', placeholder: 'e.g. 10000', icon: 'restaurant', desc: 'Monthly groceries, dining out, and daily rations.' },
  { key: 'transport', label: 'Transport & Fuel', placeholder: 'e.g. 3500', icon: 'directions_car', desc: 'Fuel, bike servicing, bus pass, or Pathao rides.' },
  { key: 'utilities', label: 'Utilities & Bills', placeholder: 'e.g. 2500', icon: 'bolt', desc: 'Electricity (NEA), Internet, mobile recharge, and water.' },
  { key: 'other', label: 'Other Fixed Expenses', placeholder: 'e.g. 2000', icon: 'receipt_long', desc: 'Subscriptions, health care, or recurring family support.' },
]

// Nepal Income Tax Calculator (FY 2080/81 individual slabs)
export function calcNepalTax(taxableIncome) {
  let remaining = Math.max(0, taxableIncome)
  let tax = 0

  const slabs = [
    { limit: 500000, rate: 0.01 },
    { limit: 200000, rate: 0.10 },
    { limit: 300000, rate: 0.20 },
    { limit: 1000000, rate: 0.30 },
  ]

  for (const slab of slabs) {
    if (remaining <= 0) break
    const amountInSlab = Math.min(remaining, slab.limit)
    tax += amountInSlab * slab.rate
    remaining -= amountInSlab
  }

  if (remaining > 0) {
    tax += remaining * 0.36
  }

  return Math.round(tax)
}

export function analyzeFinance(data) {
  const income = Math.max(0, Number(data.income) || 0)
  const emi = Math.max(0, Number(data.emi) || 0)
  const rent = Math.max(0, Number(data.rent) || 0)
  const food = Math.max(0, Number(data.food) || 0)
  const transport = Math.max(0, Number(data.transport) || 0)
  const utilities = Math.max(0, Number(data.utilities) || 0)
  const other = Math.max(0, Number(data.other) || 0)

  const fixedExpenses = emi + rent + food + transport + utilities + other
  const netLeft = income - fixedExpenses

  const idealWants = Math.round(income * 0.3)
  const fixedRatio = income > 0 ? (fixedExpenses / income) * 100 : 0
  const emiRatio = income > 0 ? (emi / income) * 100 : 0
  const rentRatio = income > 0 ? (rent / income) * 100 : 0

  let healthScore = 88
  let healthStatus = 'Healthy & Balanced'
  let healthColor = 'text-primary bg-primary/10 border-primary/20'

  if (fixedRatio > 70) {
    healthScore = 58
    healthStatus = 'Heavy Fixed Overhead'
    healthColor = 'text-amber-700 bg-amber-50 border-amber-200'
  }
  if (emiRatio > 40 || netLeft < 0) {
    healthScore = Math.max(20, 40 - (netLeft < 0 ? 20 : 0))
    healthStatus = 'Cash Flow Deficit / High Debt'
    healthColor = 'text-error bg-error-container/30 border-error/30'
  } else if (fixedRatio <= 50 && netLeft > 0) {
    healthScore = 96
    healthStatus = 'Prime Wealth Builder'
    healthColor = 'text-primary bg-primary-container/20 border-primary-container'
  }

  const safeDiscretionaryCap = Math.max(0, Math.min(idealWants, Math.round(netLeft * 0.4)))
  const investablePool = Math.max(0, netLeft - safeDiscretionaryCap)
  const investAmt = Math.round(investablePool * 0.6)
  const saveAmt = Math.round(investablePool * 0.4)

  const takeaways = []
  if (netLeft < 0) {
    takeaways.push(`You are in a monthly deficit of NPR ${Math.abs(netLeft).toLocaleString()}. Cut non-essential subscriptions and review dining out.`)
  } else {
    takeaways.push(`You retain NPR ${netLeft.toLocaleString()} uncommitted surplus each month after paying all fixed bills.`)
  }
  if (emiRatio > 35) {
    takeaways.push(`EMIs consume ${emiRatio.toFixed(0)}% of income (safe threshold ≤ 30%). Prioritize paying down the highest-rate loan.`)
  } else if (emi > 0) {
    takeaways.push(`EMI ratio is well-controlled at ${emiRatio.toFixed(0)}% of earnings.`)
  }
  if (rentRatio > 30) {
    takeaways.push(`Housing takes ${rentRatio.toFixed(0)}% of income. Try to optimize utility usage to balance your housing budget.`)
  }
  if (investAmt > 0) {
    takeaways.push(`Channel NPR ${investAmt.toLocaleString()}/mo into automated SIPs & mutual funds for compound wealth creation.`)
  }

  return {
    income,
    fixedExpenses,
    netLeft,
    fixedRatio,
    emiRatio,
    rentRatio,
    healthScore,
    healthStatus,
    healthColor,
    safeDiscretionaryCap,
    investAmt,
    saveAmt,
    takeaways,
    emergencyGoal: fixedExpenses * 6,
  }
}

export function evaluatePurchase(amt, itemTitle, result) {
  const surplus = result?.netLeft || 0
  const wantsCap = result?.safeDiscretionaryCap || 0
  const savingsPool = result?.saveAmt || 5000

  if (surplus < 0) {
    return {
      verdict: 'Not Recommended',
      badgeColor: 'text-error bg-error-container/40',
      explanation: `You currently have a monthly deficit of NPR ${Math.abs(surplus).toLocaleString()}. Buying ${itemTitle} for NPR ${amt.toLocaleString()} now will add debt.`,
      itemTitle,
      amt,
    }
  }
  if (amt <= wantsCap * 0.7) {
    return {
      verdict: 'Safe to Buy (100% Cash)',
      badgeColor: 'text-emerald-700 bg-emerald-100',
      explanation: `NPR ${amt.toLocaleString()} fits within your monthly wants limit of NPR ${wantsCap.toLocaleString()}. Pay in cash and avoid EMIs.`,
      itemTitle,
      amt,
    }
  }
  if (amt <= wantsCap * 2 && wantsCap > 0) {
    const waitMonths = Math.ceil(amt / wantsCap)
    return {
      verdict: `Save First (Wait ${waitMonths} Months)`,
      badgeColor: 'text-amber-800 bg-amber-100',
      explanation: `NPR ${amt.toLocaleString()} exceeds one month of wants budget. Save NPR ${wantsCap.toLocaleString()}/mo and buy it in ${waitMonths} months.`,
      itemTitle,
      amt,
    }
  }
  const monthsNeeded = Math.ceil(amt / Math.max(1, savingsPool))
  return {
    verdict: 'High Impact (Plan Carefully)',
    badgeColor: 'text-blue-800 bg-blue-100',
    explanation: `NPR ${amt.toLocaleString()} is a major purchase. Saving NPR ${savingsPool.toLocaleString()}/mo funds it in ${monthsNeeded} months without taking a loan.`,
    itemTitle,
    amt,
  }
}

// Match an expense transaction into one of the 6 guidance categories
export function matchGuidanceBucket(categoryName = '', description = '') {
  const text = `${categoryName} ${description}`.toLowerCase()
  const rules = [
    { key: 'emi', words: ['emi', 'loan', 'debt', 'installment', 'mortgage', 'credit card'] },
    { key: 'rent', words: ['rent', 'room', 'apartment', 'housing', 'flat', 'society'] },
    { key: 'food', words: ['food', 'grocer', 'dining', 'restaurant', 'cafe', 'khaja', 'meal', 'lunch', 'dinner'] },
    { key: 'transport', words: ['transport', 'fuel', 'petrol', 'bike', 'bus', 'pathao', 'indrive', 'taxi', 'ride'] },
    { key: 'utilities', words: ['utilit', 'bill', 'nea', 'electricity', 'water', 'internet', 'wifi', 'recharge', 'mobile'] },
  ]
  for (const rule of rules) {
    if (rule.words.some((w) => text.includes(w))) return rule.key
  }
  return 'other'
}

export function buildGuidanceFormFromTransactions(profileUser, txns, savedForm) {
  let computedIncome = 0
  const hasFixed = profileUser?.has_fixed_income !== 0 && Number(profileUser?.fixed_income) > 0

  if (hasFixed) {
    computedIncome = Number(profileUser.fixed_income)
  } else {
    const incomeByMonth = {}
    for (const t of txns) {
      if (t.type !== 'income') continue
      const ym = t.transaction_date ? t.transaction_date.slice(0, 7) : 'curr'
      incomeByMonth[ym] = (incomeByMonth[ym] || 0) + (Number(t.amount) || 0)
    }
    const months = Object.values(incomeByMonth)
    if (months.length > 0) {
      const sum = months.reduce((a, b) => a + b, 0)
      computedIncome = Math.round(sum / months.length)
    } else if (Number(profileUser?.fixed_income) > 0) {
      computedIncome = Number(profileUser.fixed_income)
    }
  }

  const sums = { emi: {}, rent: {}, food: {}, transport: {}, utilities: {}, other: {} }
  for (const t of txns) {
    if (t.type !== 'expense') continue
    const ym = t.transaction_date ? t.transaction_date.slice(0, 7) : 'curr'
    const bucket = matchGuidanceBucket(t.category_name, t.description)
    sums[bucket][ym] = (sums[bucket][ym] || 0) + (Number(t.amount) || 0)
  }

  function avgBucket(key) {
    const vals = Object.values(sums[key])
    if (vals.length > 0) {
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
    }
    return Number(savedForm?.[key]) > 0 ? Number(savedForm[key]) : 0
  }

  return {
    income: String(computedIncome),
    emi: String(avgBucket('emi')),
    rent: String(avgBucket('rent')),
    food: String(avgBucket('food')),
    transport: String(avgBucket('transport')),
    utilities: String(avgBucket('utilities')),
    other: String(avgBucket('other')),
  }
}
