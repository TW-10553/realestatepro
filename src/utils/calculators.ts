import { MonthlyFinancial, FinancialSummary, Property, LeaseContract } from '../types'

export function calcMonthlyTotalIncome(f: MonthlyFinancial): number {
  return (
    f.rentalIncome +
    f.commonAreaFee +
    f.parkingIncome +
    (f.keyMoneyIncome ?? 0) +
    (f.renewalFeeIncome ?? 0) +
    f.otherIncome
  )
}

export function calcMonthlyOpex(f: MonthlyFinancial): number {
  return (
    f.managementFee +
    f.repairFee +
    f.insuranceFee +
    f.propertyTax +
    (f.cityPlanningTax ?? 0) +
    (f.hoaFee ?? 0) +
    (f.waterUtility ?? 0) +
    (f.cleaningFee ?? 0) +
    f.otherExpenses
  )
}

export function calcMonthlyNOI(f: MonthlyFinancial): number {
  return calcMonthlyTotalIncome(f) - calcMonthlyOpex(f)
}

export function calcMonthlyCF(f: MonthlyFinancial): number {
  return calcMonthlyNOI(f) - f.loanRepayment - f.loanInterest
}

export function calcMonthlyPL(f: MonthlyFinancial): number {
  return calcMonthlyNOI(f) - f.depreciationMonthly
}

export function calcFinancialSummary(
  financials: MonthlyFinancial[],
  property: Property
): FinancialSummary {
  if (financials.length === 0) {
    return { totalIncome: 0, operatingExpenses: 0, noi: 0, cashFlow: 0, pl: 0, grossYield: 0, netYield: 0 }
  }
  const totalIncome = financials.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
  const operatingExpenses = financials.reduce((s, f) => s + calcMonthlyOpex(f), 0)
  const noi = totalIncome - operatingExpenses
  const cashFlow = financials.reduce((s, f) => s + calcMonthlyCF(f), 0)
  const pl = noi - financials.reduce((s, f) => s + f.depreciationMonthly, 0)
  const annualIncome = (totalIncome / financials.length) * 12
  const grossYield = (annualIncome / property.acquisitionCostJPY) * 100
  const annualNOI = (noi / financials.length) * 12
  const netYield = (annualNOI / property.acquisitionCostJPY) * 100
  return { totalIncome, operatingExpenses, noi, cashFlow, pl, grossYield, netYield }
}

export function calcPortfolioMetrics(properties: Property[], allFinancials: MonthlyFinancial[]) {
  const totalAcquisitionCost = properties.reduce((s, p) => s + p.acquisitionCostJPY, 0)
  const totalCurrentValuation = properties.reduce((s, p) => s + p.currentValuation, 0)
  const totalBookValue = properties.reduce((s, p) => s + p.bookValue, 0)
  const totalLoanBalance = properties.reduce((s, p) => s + p.loanBalance, 0)
  const totalUnrealizedGain = totalCurrentValuation - totalAcquisitionCost

  const recentMonth = getRecentMonth()
  const recentFinancials = allFinancials.filter(
    f => f.year === recentMonth.year && f.month === recentMonth.month
  )
  const monthlyTotalIncome = recentFinancials.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
  const monthlyNOI = recentFinancials.reduce((s, f) => s + calcMonthlyNOI(f), 0)
  const monthlyCF = recentFinancials.reduce((s, f) => s + calcMonthlyCF(f), 0)

  return {
    totalAcquisitionCost,
    totalCurrentValuation,
    totalBookValue,
    totalLoanBalance,
    totalUnrealizedGain,
    monthlyTotalIncome,
    monthlyNOI,
    monthlyCF,
    propertyCount: properties.length,
  }
}

function getRecentMonth() {
  const d = new Date()
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

export function calcVacancyRate(properties: Property[]): number {
  if (properties.length === 0) return 0
  const vacant = properties.filter(p => p.status === '空室あり').length
  return (vacant / properties.length) * 100
}

export function calcGrossYield(annualRent: number, acquisitionCost: number): number {
  if (acquisitionCost === 0) return 0
  return (annualRent / acquisitionCost) * 100
}

// CCR (Cash on Cash Return) = Annual CF / Own Equity × 100
export function calcCCR(annualCF: number, property: Property): number {
  const equity = property.ownEquity ?? (property.acquisitionCostJPY - property.loanBalance)
  if (equity <= 0) return 0
  return (annualCF / equity) * 100
}

// Occupancy rate: active lease units / total managed units
export function calcOccupancyRate(leases: LeaseContract[], totalUnits: number): number {
  if (totalUnits <= 0) return 100
  const occupied = leases.filter(l => l.status === '契約中' || l.status === '退去予定').length
  return Math.min((occupied / totalUnits) * 100, 100)
}

// Vacancy loss: (full potential rent - actual rent received) for active properties
export function calcVacancyLoss(
  leases: LeaseContract[],
  properties: Property[]
): number {
  let loss = 0
  properties.forEach(p => {
    const propLeases = leases.filter(l => l.propertyId === p.id)
    const activeLeases = propLeases.filter(l => l.status === '契約中' || l.status === '退去予定')
    const totalUnits = p.totalUnits ?? p.ownedUnits ?? 1
    const occupiedUnits = activeLeases.length
    if (occupiedUnits < totalUnits && activeLeases.length > 0) {
      const avgRent = activeLeases.reduce((s, l) => s + l.monthlyRent, 0) / activeLeases.length
      loss += avgRent * (totalUnits - occupiedUnits)
    }
  })
  return loss
}
