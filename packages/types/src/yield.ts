/**
 * Shared yield/cash-flow calculation primitives.
 *
 *   表面利回り Gross yield     = annualRent / acquisitionCost
 *   簿価利回り Book yield      = annualRent / bookValue
 *   実質利回り Real yield      = annualNOI / acquisitionCost
 *   NOI                       = totalIncome − operatingExpenses (excl. debt + dep'n)
 *   NOI yield                 = annualNOI / acquisitionCost
 *   CF (cash flow)            = NOI − loanRepayment − loanInterest
 *   PL                        = NOI − depreciation
 *   CCR                       = annualCashFlow / ownEquity
 *   Occupancy                 = occupiedDays / daysInPeriod
 *   Vacancy loss              = expectedRent − actualRent
 *
 * All calculations work in plain `number` (JPY). Callers convert
 * Prisma Decimal to number at the boundary.
 */
import { z } from 'zod'

export interface MonthlyRollup {
  rentalIncome: number
  commonAreaFeeIncome: number
  parkingIncome: number
  keyMoneyIncome: number
  renewalFeeIncome: number
  otherIncome: number

  managementFee: number
  managementTrustFee: number
  repairFee: number
  insuranceFee: number
  propertyTax: number
  cityPlanningTax: number
  hoaFee: number
  waterUtility: number
  cleaningFee: number
  otherExpenses: number

  loanRepayment: number
  loanInterest: number
  depreciationMonthly: number

  daysInPeriod: number | null
  occupiedDays: number | null
}

export interface FinancialSummary {
  totalIncome: number
  operatingExpenses: number
  noi: number
  cashFlow: number
  pl: number
  occupiedDays: number
  daysInPeriod: number
}

export function summarizeMonth(m: MonthlyRollup): FinancialSummary {
  const totalIncome =
    m.rentalIncome +
    m.commonAreaFeeIncome +
    m.parkingIncome +
    m.keyMoneyIncome +
    m.renewalFeeIncome +
    m.otherIncome

  const operatingExpenses =
    m.managementFee +
    m.managementTrustFee +
    m.repairFee +
    m.insuranceFee +
    m.propertyTax +
    m.cityPlanningTax +
    m.hoaFee +
    m.waterUtility +
    m.cleaningFee +
    m.otherExpenses

  const noi      = totalIncome - operatingExpenses
  const cashFlow = noi - m.loanRepayment - m.loanInterest
  const pl       = noi - m.depreciationMonthly

  return {
    totalIncome,
    operatingExpenses,
    noi,
    cashFlow,
    pl,
    occupiedDays: m.occupiedDays ?? 0,
    daysInPeriod: m.daysInPeriod ?? 0,
  }
}

export function sumSummaries(months: FinancialSummary[]): FinancialSummary {
  return months.reduce<FinancialSummary>(
    (a, b) => ({
      totalIncome:        a.totalIncome + b.totalIncome,
      operatingExpenses:  a.operatingExpenses + b.operatingExpenses,
      noi:                a.noi + b.noi,
      cashFlow:           a.cashFlow + b.cashFlow,
      pl:                 a.pl + b.pl,
      occupiedDays:       a.occupiedDays + b.occupiedDays,
      daysInPeriod:       a.daysInPeriod + b.daysInPeriod,
    }),
    { totalIncome: 0, operatingExpenses: 0, noi: 0, cashFlow: 0, pl: 0, occupiedDays: 0, daysInPeriod: 0 },
  )
}

export interface YieldInputs {
  acquisitionCostJpy: number
  bookValue:          number | null
  ownEquity:          number | null
  annualRent:         number       // annual rental income (rent × 12 for current contract, or summed over months)
  annualNoi:          number | null
  annualCashFlow:     number | null
}

export interface YieldOutputs {
  grossYield:  number | null   // 表面利回り
  bookYield:   number | null   // 簿価利回り
  noiYield:    number | null
  realYield:   number | null   // 実質 = NOI / cost
  ccr:         number | null   // cash-on-cash return
}

const pct = (num: number, den: number | null | undefined): number | null =>
  !den || den === 0 ? null : num / den

export function calcYields(i: YieldInputs): YieldOutputs {
  return {
    grossYield: pct(i.annualRent, i.acquisitionCostJpy),
    bookYield:  pct(i.annualRent, i.bookValue),
    noiYield:   i.annualNoi !== null ? pct(i.annualNoi, i.acquisitionCostJpy) : null,
    realYield:  i.annualNoi !== null ? pct(i.annualNoi, i.acquisitionCostJpy) : null,
    ccr:        i.annualCashFlow !== null ? pct(i.annualCashFlow, i.ownEquity) : null,
  }
}

export function occupancyRate(occupiedDays: number, daysInPeriod: number): number | null {
  return daysInPeriod === 0 ? null : occupiedDays / daysInPeriod
}

// ── DTO ───────────────────────────────────────────────────────
export const YieldQueryParams = z.object({
  year: z.coerce.number().int().gte(2000).lte(2100).optional(),
})
export type YieldQueryParams = z.infer<typeof YieldQueryParams>

export const YieldResponseSchema = z.object({
  propertyId:           z.string(),
  buildingCode:         z.string(),
  roomNumber:           z.string().nullable(),
  name:                 z.string(),
  country:              z.string(),
  prefecture:           z.string().nullable(),
  // Currency metadata — only non-trivial for overseas (e.g. NY = USD).
  // Domestic stays JPY-native: localCurrency='JPY', exchangeRate=1,
  // acquisitionCostLocal=null. Frontend uses this to render the local
  // figure alongside the JPY equivalent for overseas properties.
  localCurrency:        z.string(),
  exchangeRate:         z.number(),
  acquisitionCostLocal: z.number().nullable(),
  acquisitionCostJpy:   z.number(),
  bookValue:            z.number().nullable(),
  annualRent:           z.number(),
  annualNoi:            z.number().nullable(),
  annualCashFlow:       z.number().nullable(),
  grossYield:           z.number().nullable(),
  bookYield:            z.number().nullable(),
  noiYield:             z.number().nullable(),
  realYield:            z.number().nullable(),
  ccr:                  z.number().nullable(),
  occupancyRate:        z.number().nullable(),
})
export type YieldResponse = z.infer<typeof YieldResponseSchema>
