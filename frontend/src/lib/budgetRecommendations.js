/**
 * Dynamic income-tiered household budget benchmarks (100% balanced per tier).
 * Uses Engel's Law + CFP 50/30/20 + Nepal HBS patterns:
 * - essential (< NPR 25,000): 60% Needs / 26% Wants / 14% Savings & Debt
 * - balanced  (NPR 25k–74,999): 50% Needs / 30% Wants / 20% Savings & Debt
 * - growth    (>= NPR 75,000): 42% Needs / 28% Wants / 30% Savings & Debt
 */

export const INCOME_TIERS = {
  essential: {
    id: 'essential',
    label: '60/26/14 Essential',
    summary: 'Under NPR 25,000 · prioritizes food, rent, health & essentials',
  },
  balanced: {
    id: 'balanced',
    label: '50/30/20 Balanced',
    summary: 'NPR 25,000–74,999 · standard 50% Needs, 30% Wants, 20% Savings',
  },
  growth: {
    id: 'growth',
    label: '42/28/30 Growth',
    summary: 'NPR 75,000+ · shifts surplus into 30% Savings & Debt repayment',
  },
}

export function getIncomeTier(monthlyIncome = 0) {
  const inc = Number(monthlyIncome) || 0
  if (inc > 0 && inc < 25000) return INCOME_TIERS.essential
  if (inc >= 75000) return INCOME_TIERS.growth
  return INCOME_TIERS.balanced
}

const BUCKET_LABEL = {
  needs: 'Needs',
  wants: 'Wants',
  savings: 'Savings & Debt',
}

export const CATEGORY_BENCHMARKS = [
  {
    pattern: /rent|housing|room|flat|apartment|shelter|hostel/i,
    name: 'Housing & Rent',
    bucket: 'needs',
    percents: { essential: 22, balanced: 20, growth: 17 },
    minPercent: 15,
    maxPercent: 25,
    note: 'for rent and housing',
  },
  {
    pattern: /grocer|market|supermarket|vegetable|tarkari|ration/i,
    name: 'Groceries',
    bucket: 'needs',
    percents: { essential: 13, balanced: 10, growth: 8 },
    minPercent: 8,
    maxPercent: 15,
    note: 'for essential home groceries and pantry supplies',
  },
  {
    pattern: /health|medic|doctor|pharmacy|hospital|fitness|gym|clinic/i,
    name: 'Healthcare',
    bucket: 'needs',
    percents: { essential: 8, balanced: 7, growth: 6 },
    minPercent: 5,
    maxPercent: 10,
    note: 'for medicines, checkups, and medical care',
  },
  {
    pattern: /transport|\bcar\b|\bbike\b|fuel|petrol|diesel|\bbus\b|taxi|commute|ride|travel/i,
    name: 'Transportation',
    bucket: 'needs',
    percents: { essential: 9, balanced: 7, growth: 6 },
    minPercent: 5,
    maxPercent: 10,
    note: 'for fuel, public transit, and commute costs',
  },
  {
    pattern: /bill|utilit|electric|water|internet|wifi|phone|recharge|\bgas\b/i,
    name: 'Bills & Utilities',
    bucket: 'needs',
    percents: { essential: 8, balanced: 6, growth: 5 },
    minPercent: 5,
    maxPercent: 9,
    note: 'for electricity, water, internet, LPG, and mobile',
  },
  {
    pattern: /food|dining|restaurant|\beat\b|lunch|dinner|breakfast|snack/i,
    name: 'Food & Dining',
    bucket: 'wants',
    percents: { essential: 6, balanced: 5, growth: 5 },
    minPercent: 3,
    maxPercent: 7,
    note: 'for restaurants, cafes, snacks, and dining out',
  },
  {
    pattern: /educat|tuition|school|college|fee|course|book|study|training/i,
    name: 'Education',
    bucket: 'wants',
    percents: { essential: 6, balanced: 7, growth: 7 },
    minPercent: 5,
    maxPercent: 10,
    note: 'for tuition, books, and courses',
  },
  {
    pattern: /shop|cloth|fashion|\bwear\b|apparel|device|electron|purchase/i,
    name: 'Shopping',
    bucket: 'wants',
    percents: { essential: 4, balanced: 5, growth: 5 },
    minPercent: 3,
    maxPercent: 7,
    note: 'for clothing, apparel, and lifestyle purchases',
  },
  {
    pattern: /entertain|movie|cinema|game|hobby|outing|\bfun\b|subscript|party/i,
    name: 'Entertainment',
    bucket: 'wants',
    percents: { essential: 3, balanced: 4, growth: 4 },
    minPercent: 2,
    maxPercent: 5,
    note: 'for movies, outings, hobbies, and subscriptions',
  },
  {
    pattern: /personal|beauty|care|salon|barber|grooming/i,
    name: 'Personal Care',
    bucket: 'wants',
    percents: { essential: 2, balanced: 3, growth: 2 },
    minPercent: 2,
    maxPercent: 5,
    note: 'for grooming, haircuts, and toiletries',
  },
  {
    pattern: /gift|charity|donat|temple|puja|festival/i,
    name: 'Gifts & Charity',
    bucket: 'wants',
    percents: { essential: 2, balanced: 3, growth: 2 },
    minPercent: 2,
    maxPercent: 5,
    note: 'for festivals, gifts, and donations',
  },
  {
    pattern: /invest|saving|mutual|share|stock|gold/i,
    name: 'Savings & Investments',
    bucket: 'savings',
    percents: { essential: 10, balanced: 15, growth: 25 },
    minPercent: 10,
    maxPercent: 30,
    note: 'for emergency reserves and long-term investments',
  },
  {
    pattern: /debt|loan|emi|mortgage|credit|interest/i,
    name: 'Debt & EMI',
    bucket: 'savings',
    percents: { essential: 4, balanced: 5, growth: 5 },
    minPercent: 2,
    maxPercent: 10,
    note: 'for loan repayments and EMI',
  },
]

const DEFAULT_BENCHMARK = {
  name: 'General Expenses',
  bucket: 'wants',
  percents: { essential: 3, balanced: 3, growth: 3 },
  minPercent: 2,
  maxPercent: 5,
  note: 'buffer for miscellaneous everyday expenses',
}

function resolveBenchmark(entry, tier, overrideName) {
  const targetPercent = entry.percents[tier.id]
  return {
    name: overrideName || entry.name,
    bucket: entry.bucket,
    tier: tier.id,
    targetPercent,
    minPercent: entry.minPercent,
    maxPercent: entry.maxPercent,
    tip: `${BUCKET_LABEL[entry.bucket]} (${tier.label}): ${targetPercent}% recommended ${entry.note}.`,
  }
}

/**
 * Find dynamic benchmark guidelines for a category and monthly income level.
 */
export function getCategoryBenchmark(categoryName = '', monthlyIncome = 0) {
  const tier = getIncomeTier(monthlyIncome)
  if (!categoryName) return resolveBenchmark(DEFAULT_BENCHMARK, tier)
  const found = CATEGORY_BENCHMARKS.find((b) => b.pattern.test(categoryName))
  return found ? resolveBenchmark(found, tier) : resolveBenchmark(DEFAULT_BENCHMARK, tier, categoryName)
}

/**
 * Calculate the suggested budget limit for a category based on monthly income.
 * Uses the active income tier (essential / balanced / growth) for targetPercent.
 */
export function calculateSuggestedBudget(categoryName, monthlyIncome = 0) {
  const income = Math.max(0, Number(monthlyIncome) || 0)
  const basisIncome = income > 0 ? income : 50000
  const benchmark = getCategoryBenchmark(categoryName, basisIncome)
  const tier = getIncomeTier(basisIncome)

  const rawSuggested = (basisIncome * benchmark.targetPercent) / 100
  const suggestedAmount =
    income > 0
      ? (rawSuggested >= 500 ? Math.round(rawSuggested / 50) * 50 : Math.round(rawSuggested))
      : Math.round(rawSuggested)

  return {
    benchmark,
    tier,
    targetPercent: benchmark.targetPercent,
    suggestedAmount,
    monthlyIncome: income,
    hasIncome: income > 0,
    tip: benchmark.tip,
  }
}

/**
 * Calculate comprehensive spending and budget performance analytics.
 */
export function getSpendingAnalysis(spent = 0, budgetAmount = 0, monthlyIncome = 0, categoryName = '') {
  const spentNum = Math.max(0, Number(spent) || 0)
  const budgetNum = Math.max(0, Number(budgetAmount) || 0)
  const incomeNum = Math.max(0, Number(monthlyIncome) || 0)
  const benchmark = getCategoryBenchmark(categoryName, incomeNum)

  const spentPercentOfBudget = budgetNum > 0 ? (spentNum / budgetNum) * 100 : 0
  const spentPercentOfIncome = incomeNum > 0 ? (spentNum / incomeNum) * 100 : 0
  const budgetPercentOfIncome = incomeNum > 0 ? (budgetNum / incomeNum) * 100 : 0

  const { suggestedAmount } = calculateSuggestedBudget(categoryName, incomeNum)
  const isSuggested = budgetNum > 0 && Math.abs(budgetNum - suggestedAmount) <= (suggestedAmount * 0.05 + 1)

  return {
    targetPercent: benchmark.targetPercent,
    spentPercentOfIncome: Number(spentPercentOfIncome.toFixed(1)),
    budgetPercentOfIncome: Number(budgetPercentOfIncome.toFixed(1)),
    spentPercentOfBudget: Number(spentPercentOfBudget.toFixed(1)),
    suggestedAmount,
    isSuggested,
    isOverBudget: budgetNum > 0 && spentNum > budgetNum,
    isNearBudget: budgetNum > 0 && spentNum >= budgetNum * 0.8 && spentNum <= budgetNum,
    isOverTarget: incomeNum > 0 && spentPercentOfIncome > benchmark.targetPercent,
    tip: benchmark.tip,
  }
}
