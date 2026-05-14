import { MonthlyFinancial } from '../types'

// 12 months: May 2025 – Apr 2026
const MONTHS: [number, number][] = [
  [2025, 5], [2025, 6], [2025, 7], [2025, 8], [2025, 9], [2025, 10],
  [2025, 11], [2025, 12], [2026, 1], [2026, 2], [2026, 3], [2026, 4],
]

function gen(
  propertyId: string,
  base: {
    rent: number; commonArea: number; parking: number; otherIncome: number
    mgmt: number; repair: number; insurance: number; tax: number
    loanP: number; loanI: number; depr: number; otherExp: number
  },
  seed: number
): MonthlyFinancial[] {
  return MONTHS.map(([year, month], i) => {
    const jitter = ((seed * (i + 1) * 137) % 60) / 1000 - 0.03
    return {
      id: `fin-${propertyId}-${year}-${month}`,
      propertyId,
      year,
      month,
      rentalIncome:      Math.round(base.rent * (1 + jitter)),
      commonAreaFee:     base.commonArea,
      parkingIncome:     base.parking,
      otherIncome:       i === 2 || i === 8 ? base.otherIncome : 0,
      managementFee:     base.mgmt,
      repairFee:         i === 3 || i === 9 ? Math.round(base.repair * 3) : Math.round(base.repair * 0.3),
      insuranceFee:      i === 0 ? base.insurance * 12 : 0,
      propertyTax:       [5, 6, 8].includes(month) ? Math.round(base.tax / 3) : 0,
      loanRepayment:     base.loanP,
      loanInterest:      base.loanI,
      depreciationMonthly: base.depr,
      otherExpenses:     Math.round(base.otherExp * (1 + jitter * 0.5)),
    }
  })
}

const fin001 = gen('prop-001', {
  rent: 280_000, commonArea: 8_000, parking: 0, otherIncome: 5_000,
  mgmt: 14_000, repair: 8_000, insurance: 36_000, tax: 96_000,
  loanP: 87_000, loanI: 63_000, depr: 116_667, otherExp: 5_000,
}, 101)

const fin002 = gen('prop-002', {
  rent: 1_980_000, commonArea: 55_000, parking: 30_000, otherIncome: 20_000,
  mgmt: 99_000, repair: 40_000, insurance: 180_000, tax: 780_000,
  loanP: 580_000, loanI: 420_000, depr: 791_667, otherExp: 30_000,
}, 202)

const fin003 = gen('prop-003', {
  rent: 1_560_000, commonArea: 65_000, parking: 0, otherIncome: 10_000,
  mgmt: 78_000, repair: 35_000, insurance: 240_000, tax: 1_020_000,
  loanP: 650_000, loanI: 375_000, depr: 520_833, otherExp: 25_000,
}, 303)

const fin004 = gen('prop-004', {
  rent: 220_000, commonArea: 0, parking: 0, otherIncome: 0,
  mgmt: 22_000, repair: 5_000, insurance: 60_000, tax: 0,
  loanP: 0, loanI: 0, depr: 66_667, otherExp: 10_000,
}, 404)

const fin005 = gen('prop-005', {
  rent: 230_000, commonArea: 0, parking: 0, otherIncome: 0,
  mgmt: 11_500, repair: 8_000, insurance: 48_000, tax: 144_000,
  loanP: 110_000, loanI: 57_000, depr: 110_000, otherExp: 5_000,
}, 505)

export const mockFinancials: MonthlyFinancial[] = [
  ...fin001, ...fin002, ...fin003, ...fin004, ...fin005,
]
