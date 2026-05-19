import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import {
  MonthlyFinancialUpsertInput,
  MonthlyFinancialListQuery,
} from '@phase1/types'
import { summarizeMonth, sumSummaries, type MonthlyRollup } from '@phase1/types'
import { dec, serialize } from '../common/decimal'

@Injectable()
export class MonthlyFinancialsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: MonthlyFinancialListQuery) {
    const where: Record<string, unknown> = {}
    if (q.propertyId) where.propertyId = q.propertyId
    if (q.year)       where.year = q.year
    if (q.month)      where.month = q.month

    const [items, total] = await this.prisma.$transaction([
      this.prisma.monthlyFinancial.findMany({
        where,
        orderBy: [{ year: 'asc' }, { month: 'asc' }],
        take: q.take,
        skip: q.skip,
      }),
      this.prisma.monthlyFinancial.count({ where }),
    ])
    return { items: serialize(items), total, take: q.take, skip: q.skip }
  }

  /**
   * Property-year summary: monthly breakdown + annual rollup.
   * Used by yield calcs and the property detail screen.
   */
  async propertyYearSummary(propertyId: string, year: number) {
    const months = await this.prisma.monthlyFinancial.findMany({
      where: { propertyId, year },
      orderBy: { month: 'asc' },
    })
    const summaries = months.map((m) => summarizeMonth(toRollup(m)))
    const annual = sumSummaries(summaries)
    return {
      propertyId,
      year,
      months: months.map((m, i) => ({ ...serialize(m), summary: summaries[i] })),
      annual,
    }
  }

  async upsert(data: MonthlyFinancialUpsertInput) {
    const upserted = await this.prisma.monthlyFinancial.upsert({
      where: {
        propertyId_year_month: {
          propertyId: data.propertyId,
          year:       data.year,
          month:      data.month,
        },
      },
      update: {
        rentalIncome:        dec(data.rentalIncome)!,
        commonAreaFeeIncome: dec(data.commonAreaFeeIncome)!,
        parkingIncome:       dec(data.parkingIncome)!,
        keyMoneyIncome:      dec(data.keyMoneyIncome)!,
        renewalFeeIncome:    dec(data.renewalFeeIncome)!,
        otherIncome:         dec(data.otherIncome)!,
        managementFee:       dec(data.managementFee)!,
        managementTrustFee:  dec(data.managementTrustFee)!,
        repairFee:           dec(data.repairFee)!,
        insuranceFee:        dec(data.insuranceFee)!,
        propertyTax:         dec(data.propertyTax)!,
        cityPlanningTax:     dec(data.cityPlanningTax)!,
        hoaFee:              dec(data.hoaFee)!,
        waterUtility:        dec(data.waterUtility)!,
        cleaningFee:         dec(data.cleaningFee)!,
        otherExpenses:       dec(data.otherExpenses)!,
        loanRepayment:       dec(data.loanRepayment)!,
        loanInterest:        dec(data.loanInterest)!,
        depreciationMonthly: dec(data.depreciationMonthly)!,
        daysInPeriod:        data.daysInPeriod ?? null,
        occupiedDays:        data.occupiedDays ?? null,
      },
      create: {
        propertyId:          data.propertyId,
        year:                data.year,
        month:               data.month,
        rentalIncome:        dec(data.rentalIncome)!,
        commonAreaFeeIncome: dec(data.commonAreaFeeIncome)!,
        parkingIncome:       dec(data.parkingIncome)!,
        keyMoneyIncome:      dec(data.keyMoneyIncome)!,
        renewalFeeIncome:    dec(data.renewalFeeIncome)!,
        otherIncome:         dec(data.otherIncome)!,
        managementFee:       dec(data.managementFee)!,
        managementTrustFee:  dec(data.managementTrustFee)!,
        repairFee:           dec(data.repairFee)!,
        insuranceFee:        dec(data.insuranceFee)!,
        propertyTax:         dec(data.propertyTax)!,
        cityPlanningTax:     dec(data.cityPlanningTax)!,
        hoaFee:              dec(data.hoaFee)!,
        waterUtility:        dec(data.waterUtility)!,
        cleaningFee:         dec(data.cleaningFee)!,
        otherExpenses:       dec(data.otherExpenses)!,
        loanRepayment:       dec(data.loanRepayment)!,
        loanInterest:        dec(data.loanInterest)!,
        depreciationMonthly: dec(data.depreciationMonthly)!,
        daysInPeriod:        data.daysInPeriod ?? null,
        occupiedDays:        data.occupiedDays ?? null,
      },
    })
    return serialize(upserted)
  }

  async remove(id: string) {
    const exists = await this.prisma.monthlyFinancial.findUnique({ where: { id } })
    if (!exists) throw new NotFoundException(`Financial ${id} not found`)
    await this.prisma.monthlyFinancial.delete({ where: { id } })
    return { id, deleted: true }
  }
}

/** Convert a Prisma MonthlyFinancial row to the plain-number rollup shape. */
export function toRollup(m: {
  rentalIncome:        unknown
  commonAreaFeeIncome: unknown
  parkingIncome:       unknown
  keyMoneyIncome:      unknown
  renewalFeeIncome:    unknown
  otherIncome:         unknown
  managementFee:       unknown
  managementTrustFee:  unknown
  repairFee:           unknown
  insuranceFee:        unknown
  propertyTax:         unknown
  cityPlanningTax:     unknown
  hoaFee:              unknown
  waterUtility:        unknown
  cleaningFee:         unknown
  otherExpenses:       unknown
  loanRepayment:       unknown
  loanInterest:        unknown
  depreciationMonthly: unknown
  daysInPeriod:        number | null
  occupiedDays:        number | null
}): MonthlyRollup {
  const n = (v: unknown) => Number(v ?? 0)
  return {
    rentalIncome:        n(m.rentalIncome),
    commonAreaFeeIncome: n(m.commonAreaFeeIncome),
    parkingIncome:       n(m.parkingIncome),
    keyMoneyIncome:      n(m.keyMoneyIncome),
    renewalFeeIncome:    n(m.renewalFeeIncome),
    otherIncome:         n(m.otherIncome),
    managementFee:       n(m.managementFee),
    managementTrustFee:  n(m.managementTrustFee),
    repairFee:           n(m.repairFee),
    insuranceFee:        n(m.insuranceFee),
    propertyTax:         n(m.propertyTax),
    cityPlanningTax:     n(m.cityPlanningTax),
    hoaFee:              n(m.hoaFee),
    waterUtility:        n(m.waterUtility),
    cleaningFee:         n(m.cleaningFee),
    otherExpenses:       n(m.otherExpenses),
    loanRepayment:       n(m.loanRepayment),
    loanInterest:        n(m.loanInterest),
    depreciationMonthly: n(m.depreciationMonthly),
    daysInPeriod:        m.daysInPeriod,
    occupiedDays:        m.occupiedDays,
  }
}
