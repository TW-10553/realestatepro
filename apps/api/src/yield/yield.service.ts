import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import {
  calcYields,
  occupancyRate,
  summarizeMonth,
  sumSummaries,
  type YieldResponse,
} from '@phase1/types'
import { toRollup } from '../monthly-financials/monthly-financials.service'

const ACTIVE_LEASE_STATUSES = [
  'ACTIVE',
  'CONFIRMED',
  'CORPORATE_HOUSING',
  'APPLIED',
  'NEGOTIATING',
] as const

@Injectable()
export class YieldService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Per-property yield. Matches the source spreadsheet:
   *   表面利回り = monthlyRent × 12 / acquisitionCost
   *   簿価利回り = monthlyRent × 12 / bookValue
   * NOI/CF/real yield use lease-driven annual figures (contracted run rate),
   * with property-level annual tax and monthly management fees expanded ×12.
   * If a full 12 months of MonthlyFinancial data exists, those override.
   */
  async forProperty(propertyId: string, year?: number): Promise<YieldResponse> {
    const p = await this.prisma.property.findFirst({
      where: { id: propertyId, deletedAt: null },
      include: {
        leases: {
          where: { deletedAt: null, status: { in: ACTIVE_LEASE_STATUSES as unknown as string[] } as never },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
      },
    })
    if (!p) throw new NotFoundException(`Property ${propertyId} not found`)

    const acquisitionCostJpy = Number(p.acquisitionCostJpy)
    const purchasePrice      = p.purchasePrice !== null ? Number(p.purchasePrice) : null
    const bookValue          = p.bookValue !== null ? Number(p.bookValue) : null
    const ownEquity          = p.ownEquity !== null ? Number(p.ownEquity) : null
    const annualPropertyTax  = p.annualPropertyTax !== null ? Number(p.annualPropertyTax) : 0
    const monthlyMgmtFee     = p.managementFeeMonthly !== null ? Number(p.managementFeeMonthly) : 0
    const annualMgmtFee      = monthlyMgmtFee * 12

    const activeLease = p.leases[0]
    const monthlyRent  = activeLease ? Number(activeLease.monthlyRent) : 0
    const monthlyTrust = activeLease ? Number(activeLease.managementTrustFee) : 0
    const annualRentFromLease  = monthlyRent  * 12
    const annualTrustFromLease = monthlyTrust * 12

    // Property-tax + property-level mgmt + lease-level trust fee
    const annualOpEx = annualPropertyTax + annualMgmtFee + annualTrustFromLease

    // If full year of MonthlyFinancial exists, override
    const targetYear = year ?? new Date().getFullYear()
    const months = await this.prisma.monthlyFinancial.findMany({
      where: { propertyId, year: targetYear },
    })
    const hasFullYear = months.length >= 12

    let annualRent     = annualRentFromLease
    let annualNoi: number | null = annualRentFromLease > 0 ? annualRentFromLease - annualOpEx : null
    let annualCashFlow: number | null = annualNoi // no loan in seed data
    let occupied = 0
    let inPeriod = 0

    if (hasFullYear) {
      const summaries = months.map((m) => summarizeMonth(toRollup(m)))
      const sum = sumSummaries(summaries)
      annualRent     = sum.totalIncome
      annualNoi      = sum.noi
      annualCashFlow = sum.cashFlow
      occupied       = sum.occupiedDays
      inPeriod       = sum.daysInPeriod
    } else if (months.length > 0) {
      // Partial-year data: keep lease-driven yield numbers, but use real
      // occupancy from whatever months we do have
      for (const m of months) {
        occupied += m.occupiedDays ?? 0
        inPeriod += m.daysInPeriod ?? 0
      }
    }

    const yields = calcYields({
      acquisitionCostJpy,
      purchasePrice,
      bookValue,
      ownEquity,
      annualRent,
      annualNoi,
      annualCashFlow,
    })

    return {
      propertyId:           p.id,
      buildingCode:         p.buildingCode,
      roomNumber:           p.roomNumber,
      name:                 p.name,
      country:              p.country,
      prefecture:           p.prefecture,
      localCurrency:        p.localCurrency,
      exchangeRate:         Number(p.exchangeRate),
      acquisitionCostLocal: p.acquisitionCostLocal !== null ? Number(p.acquisitionCostLocal) : null,
      acquisitionCostJpy,
      purchasePrice,
      bookValue,
      annualRent,
      annualNoi,
      annualCashFlow,
      grossYield:           yields.grossYield,
      bookYield:            yields.bookYield,
      noiYield:             yields.noiYield,
      realYield:            yields.realYield,
      ccr:                  yields.ccr,
      occupancyRate:        inPeriod > 0 ? occupancyRate(occupied, inPeriod) : null,
    }
  }

  /** Portfolio-wide list of yields (one row per property). */
  async portfolio(year?: number) {
    const properties = await this.prisma.property.findMany({
      where: { deletedAt: null },
      select: { id: true },
      orderBy: [{ buildingCode: 'asc' }, { roomNumber: 'asc' }],
    })

    const items = await Promise.all(
      properties.map((p) => this.forProperty(p.id, year)),
    )

    const acquisitionCostJpy = items.reduce((s, i) => s + i.acquisitionCostJpy, 0)
    const bookValue          = items.reduce((s, i) => s + (i.bookValue ?? 0), 0)
    const annualRent         = items.reduce((s, i) => s + i.annualRent, 0)
    const annualNoi          = items.reduce((s, i) => s + (i.annualNoi ?? 0), 0)
    const annualCashFlow     = items.reduce((s, i) => s + (i.annualCashFlow ?? 0), 0)

    return {
      items,
      totals: {
        acquisitionCostJpy,
        bookValue,
        annualRent,
        annualNoi,
        annualCashFlow,
        avgGrossYield: acquisitionCostJpy > 0 ? annualRent / acquisitionCostJpy : null,
        avgBookYield:  bookValue          > 0 ? annualRent / bookValue          : null,
        avgNoiYield:   acquisitionCostJpy > 0 && items.some((i) => i.annualNoi !== null)
          ? annualNoi / acquisitionCostJpy
          : null,
      },
    }
  }

  /** Dashboard KPI summary. */
  async dashboard(year?: number) {
    const portfolio = await this.portfolio(year)
    const propertyCount = portfolio.items.length

    const targetYear = year ?? new Date().getFullYear()
    const targetMonth = new Date().getMonth() + 1

    const monthRows = await this.prisma.monthlyFinancial.findMany({
      where: { year: targetYear, month: targetMonth },
    })
    const monthRentIncome = monthRows.reduce((s, m) => s + Number(m.rentalIncome), 0)

    const occupiedLeases = await this.prisma.lease.count({
      where: {
        deletedAt: null,
        status:    { in: ['ACTIVE', 'CONFIRMED', 'CORPORATE_HOUSING'] },
        endDate:   { gte: new Date() },
      },
    })
    const expiringSoon = await this.prisma.lease.count({
      where: {
        deletedAt: null,
        status:    { in: ['ACTIVE', 'CORPORATE_HOUSING'] },
        endDate:   { lte: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60) },
      },
    })

    return {
      propertyCount,
      occupiedLeases,
      vacantCount:           Math.max(0, propertyCount - occupiedLeases),
      leasesExpiringIn60Days: expiringSoon,
      monthlyRentIncome:     monthRentIncome,
      annualRent:            portfolio.totals.annualRent,
      totalAcquisitionCost:  portfolio.totals.acquisitionCostJpy,
      totalBookValue:        portfolio.totals.bookValue,
      avgGrossYield:         portfolio.totals.avgGrossYield,
      avgBookYield:          portfolio.totals.avgBookYield,
      avgNoiYield:           portfolio.totals.avgNoiYield,
      totalNoi:              portfolio.totals.annualNoi,
      totalCashFlow:         portfolio.totals.annualCashFlow,
    }
  }
}
