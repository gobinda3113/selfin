/**
 * Cash Flow Linear Regression & Forecasting Utility
 * Uses ordinary least squares (y = mx + c) to model trends and project next month's cash flow.
 */

export function calculateLinearRegression(points) {
  const n = points.length
  if (n < 2) return null

  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumX2 = 0

  for (let i = 0; i < n; i++) {
    const x = i + 1
    const y = points[i]
    sumX += x
    sumY += y
    sumXY += x * y
    sumX2 += x * x
  }

  const denominator = n * sumX2 - sumX * sumX
  if (denominator === 0) return null

  const slope = (n * sumXY - sumX * sumY) / denominator
  const intercept = (sumY - slope * sumX) / n

  return { slope, intercept, predict: (x) => slope * x + intercept }
}

export function generateCashFlowForecast(historicalData = []) {
  if (!Array.isArray(historicalData) || historicalData.length === 0) {
    return null
  }

  // Preserve chronological order: sort by YYYY-MM (`ym` or `month`) when available
  const sorted = [...historicalData].sort((a, b) => {
    const ka = a.ym || (String(a.month || '').includes('-') ? a.month : '')
    const kb = b.ym || (String(b.month || '').includes('-') ? b.month : '')
    if (ka && kb) return ka.localeCompare(kb)
    return 0
  })

  const incomeSeries = sorted.map((d) => Number(d.income) || 0)
  const expenseSeries = sorted.map((d) => Number(d.expense) || 0)

  const n = sorted.length
  const nextX = n + 1

  const incomeReg = calculateLinearRegression(incomeSeries)
  const expenseReg = calculateLinearRegression(expenseSeries)

  // Default to average if fewer than 2 points
  const avgIncome = incomeSeries.reduce((a, b) => a + b, 0) / (n || 1)
  const avgExpense = expenseSeries.reduce((a, b) => a + b, 0) / (n || 1)

  const rawProjectedIncome = incomeReg ? incomeReg.predict(nextX) : avgIncome
  const rawProjectedExpense = expenseReg ? expenseReg.predict(nextX) : avgExpense

  const projectedIncome = Math.max(0, Math.round(rawProjectedIncome))
  const projectedExpense = Math.max(0, Math.round(rawProjectedExpense))
  const projectedSavings = projectedIncome - projectedExpense

  // Calculate next month label (e.g. "Dec 26 (Forecast)" or "Dec (Forecast)")
  const lastItem = sorted[n - 1]
  const lastYm = lastItem?.ym || ''
  const lastMonth = lastYm || lastItem?.month || ''
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  let nextMonthName = 'Next Month (Forecast)'
  let nextMonthKey = ''

  if (/^\d{4}-\d{2}/.test(lastMonth)) {
    const [y, m] = lastMonth.split('-').map(Number)
    const nextDate = new Date(y, m, 1)
    if (!isNaN(nextDate.getTime())) {
      nextMonthKey = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`
      nextMonthName = `${monthNames[nextDate.getMonth()]} ${String(nextDate.getFullYear()).slice(-2)} (Forecast)`
    }
  } else {
    const foundIdx = monthNames.findIndex((m) => m.toLowerCase() === lastMonth.toLowerCase().slice(0, 3))
    if (foundIdx !== -1) {
      const nextIdx = (foundIdx + 1) % 12
      nextMonthName = `${monthNames[nextIdx]} (Forecast)`
    } else {
      const cur = new Date()
      const nextIdx = (cur.getMonth() + 1) % 12
      nextMonthName = `${monthNames[nextIdx]} (Forecast)`
    }
  }

  // Trend determination
  const expenseSlope = expenseReg?.slope || 0
  let trendStatus = 'Healthy & Stable'
  let recommendation = 'Your spending trajectory remains disciplined and well aligned with your monthly inflows.'

  if (expenseSlope > 1500) {
    trendStatus = 'Rising Outflows Warning'
    recommendation = `Expenses are trending upward by ~NPR ${Math.round(expenseSlope).toLocaleString()}/month. Review non-essential categories before the next month starts.`
  } else if (projectedSavings < 0) {
    trendStatus = 'Projected Cash Flow Deficit'
    recommendation = `Forecast indicates expenses may surpass income next month by NPR ${Math.abs(projectedSavings).toLocaleString()}. Consider pausing discretionary purchases.`
  } else if (projectedSavings > projectedIncome * 0.3) {
    trendStatus = 'Strong Savings Momentum'
    recommendation = `Projected savings rate is strong (~${Math.round((projectedSavings / (projectedIncome || 1)) * 100)}%). Consider directing the surplus into automated investments or goal funds.`
  }

  return {
    nextMonthKey,
    nextMonthName,
    projectedIncome,
    projectedExpense,
    projectedSavings,
    trendStatus,
    recommendation,
  }
}
