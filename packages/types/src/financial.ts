import { z } from 'zod'

const money = z.coerce.number().nonnegative()

export const MonthlyFinancialUpsertInput = z.object({
  propertyId:           z.string().min(1),
  year:                 z.coerce.number().int().gte(2000).lte(2100),
  month:                z.coerce.number().int().gte(1).lte(12),

  rentalIncome:         money.default(0),
  commonAreaFeeIncome:  money.default(0),
  parkingIncome:        money.default(0),
  keyMoneyIncome:       money.default(0),
  renewalFeeIncome:     money.default(0),
  otherIncome:          money.default(0),

  managementFee:        money.default(0),
  managementTrustFee:   money.default(0),
  repairFee:            money.default(0),
  insuranceFee:         money.default(0),
  propertyTax:          money.default(0),
  cityPlanningTax:      money.default(0),
  hoaFee:               money.default(0),
  waterUtility:         money.default(0),
  cleaningFee:          money.default(0),
  otherExpenses:        money.default(0),

  loanRepayment:        money.default(0),
  loanInterest:         money.default(0),
  depreciationMonthly:  money.default(0),

  daysInPeriod:         z.coerce.number().int().positive().max(31).optional().nullable(),
  occupiedDays:         z.coerce.number().int().nonnegative().max(31).optional().nullable(),
})
export type MonthlyFinancialUpsertInput = z.infer<typeof MonthlyFinancialUpsertInput>

export const MonthlyFinancialListQuery = z.object({
  propertyId: z.string().optional(),
  year:       z.coerce.number().int().gte(2000).lte(2100).optional(),
  month:      z.coerce.number().int().gte(1).lte(12).optional(),
  take:       z.coerce.number().int().positive().max(500).default(120),
  skip:       z.coerce.number().int().nonnegative().default(0),
})
export type MonthlyFinancialListQuery = z.infer<typeof MonthlyFinancialListQuery>
