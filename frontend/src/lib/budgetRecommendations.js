/**
 * Standard financial guidelines & category benchmark recommendations.
 * Percentages are based on standard 50/30/20 budgeting principles adapted
 * for typical household expense categories in Nepal and globally.
 */

export const CATEGORY_BENCHMARKS = [
  {
    pattern: /rent|housing|room|flat|apartment|shelter|hostel/i,
    name: 'Housing & Rent',
    targetPercent: 22,
    minPercent: 18,
    maxPercent: 25,
    tip: 'Recommended 18–25% of monthly income for rent/housing.',
  },
  {
    pattern: /food|dining|restaurant|\beat\b|lunch|dinner|breakfast|snack/i,
    name: 'Food & Dining',
    targetPercent: 10,
    minPercent: 8,
    maxPercent: 12,
    tip: 'Recommended 8–10% for meals and dining out.',
  },
  {
    pattern: /grocer|market|supermarket|vegetable|tarkari|ration/i,
    name: 'Groceries',
    targetPercent: 10,
    minPercent: 8,
    maxPercent: 12,
    tip: 'Recommended 8–12% for essential groceries and pantry supplies.',
  },
  {
    pattern: /transport|\bcar\b|\bbike\b|fuel|petrol|diesel|\bbus\b|taxi|commute|ride|travel/i,
    name: 'Transportation',
    targetPercent: 7,
    minPercent: 5,
    maxPercent: 10,
    tip: 'Recommended 5–10% for fuel, public transport, and vehicle maintenance.',
  },
  {
    pattern: /bill|utilit|electric|water|internet|wifi|phone|recharge|\bgas\b/i,
    name: 'Bills & Utilities',
    targetPercent: 7,
    minPercent: 5,
    maxPercent: 8,
    tip: 'Recommended 5–8% for electricity, water, internet, and mobile recharges.',
  },
  {
    pattern: /health|medic|doctor|pharmacy|hospital|fitness|gym|clinic/i,
    name: 'Healthcare',
    targetPercent: 4,
    minPercent: 3,
    maxPercent: 6,
    tip: 'Recommended 4–6% for medicines, medical checkups, and health care.',
  },
  {
    pattern: /educat|tuition|school|college|fee|course|book|study|training/i,
    name: 'Education',
    targetPercent: 7,
    minPercent: 5,
    maxPercent: 10,
    tip: 'Recommended 5–10% for school/college tuition, books, and courses.',
  },
  {
    pattern: /shop|cloth|fashion|\bwear\b|apparel|device|electron|purchase/i,
    name: 'Shopping',
    targetPercent: 5,
    minPercent: 3,
    maxPercent: 8,
    tip: 'Recommended 5–8% for clothing, lifestyle purchases, and electronics.',
  },
  {
    pattern: /entertain|movie|cinema|game|hobby|outing|\bfun\b|subscript|party/i,
    name: 'Entertainment',
    targetPercent: 4,
    minPercent: 3,
    maxPercent: 5,
    tip: 'Recommended 3–5% for entertainment, streaming, movies, and hobbies.',
  },
  {
    pattern: /debt|loan|emi|mortgage|credit|interest/i,
    name: 'Debt & EMI',
    targetPercent: 10,
    minPercent: 5,
    maxPercent: 15,
    tip: 'Keep debt repayments and EMI below 10–15% of your total earnings.',
  },
  {
    pattern: /personal|beauty|care|salon|barber|grooming/i,
    name: 'Personal Care',
    targetPercent: 5,
    minPercent: 3,
    maxPercent: 6,
    tip: 'Recommended 3–5% for grooming, haircuts, and personal care.',
  },
  {
    pattern: /gift|charity|donat|temple|puja|festival/i,
    name: 'Gifts & Charity',
    targetPercent: 3,
    minPercent: 2,
    maxPercent: 5,
    tip: 'Recommended 2–4% for gifts, donations, and social occasions.',
  },
  {
    pattern: /invest|saving|mutual|share|stock|gold/i,
    name: 'Savings & Investments',
    targetPercent: 20,
    minPercent: 15,
    maxPercent: 30,
    tip: 'Recommended 20% minimum towards personal savings and reserves.',
  },
]

const DEFAULT_BENCHMARK = {
  name: 'General Expenses',
  targetPercent: 4,
  minPercent: 3,
  maxPercent: 6,
  tip: 'Recommended 4–5% buffer for miscellaneous and everyday expenses.',
}

/**
 * Find recommended benchmark guidelines for a given category name.
 */
export function getCategoryBenchmark(categoryName = '') {
  if (!categoryName) return DEFAULT_BENCHMARK
  const found = CATEGORY_BENCHMARKS.find((b) => b.pattern.test(categoryName))
  return found || { ...DEFAULT_BENCHMARK, name: categoryName }
}

/**
 * Calculate the suggested budget limit for a category based on monthly income.
 * If monthlyIncome is 0 or negative, a reasonable fallback recommendation is provided.
 */
export function calculateSuggestedBudget(categoryName, monthlyIncome = 0) {
  const benchmark = getCategoryBenchmark(categoryName)
  const income = Math.max(0, Number(monthlyIncome) || 0)
  
  if (income > 0) {
    const rawSuggested = (income * benchmark.targetPercent) / 100
    const roundedSuggested = rawSuggested >= 500 
      ? Math.round(rawSuggested / 50) * 50 
      : Math.round(rawSuggested)

    return {
      benchmark,
      targetPercent: benchmark.targetPercent,
      suggestedAmount: roundedSuggested,
      monthlyIncome: income,
      hasIncome: true,
      tip: benchmark.tip,
    }
  }

  const baseReference = 50000
  const fallbackAmount = Math.round((baseReference * benchmark.targetPercent) / 100)

  return {
    benchmark,
    targetPercent: benchmark.targetPercent,
    suggestedAmount: fallbackAmount,
    monthlyIncome: 0,
    hasIncome: false,
    tip: benchmark.tip,
  }
}

/**
 * Calculate comprehensive spending and budget performance analytics.
 */
export function getSpendingAnalysis(spent = 0, budgetAmount = 0, monthlyIncome = 0, categoryName = '') {
  const benchmark = getCategoryBenchmark(categoryName)
  const spentNum = Math.max(0, Number(spent) || 0)
  const budgetNum = Math.max(0, Number(budgetAmount) || 0)
  const incomeNum = Math.max(0, Number(monthlyIncome) || 0)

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
