import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import {
  PropertyCreateInput,
  PropertyUpdateInput,
  PropertyListQuery,
} from '@phase1/types'
import { dec, serialize } from '../common/decimal'

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PropertyListQuery) {
    const where: Record<string, unknown> = { deletedAt: null }
    if (q.status)   where.status = q.status
    if (q.category) where.category = q.category
    if (q.location) where.location = q.location
    if (q.search) {
      where.OR = [
        { name:         { contains: q.search, mode: 'insensitive' } },
        { buildingCode: { contains: q.search, mode: 'insensitive' } },
        { roomNumber:   { contains: q.search } },
        { address:      { contains: q.search, mode: 'insensitive' } },
      ]
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        orderBy: [{ buildingCode: 'asc' }, { roomNumber: 'asc' }],
        take: q.take,
        skip: q.skip,
      }),
      this.prisma.property.count({ where }),
    ])

    return { items: serialize(items), total, take: q.take, skip: q.skip }
  }

  async get(id: string) {
    const p = await this.prisma.property.findFirst({
      where: { id, deletedAt: null },
      include: {
        leases:    { where: { deletedAt: null }, orderBy: { startDate: 'desc' } },
        loans:     true,
        vacancies: { orderBy: { vacancyStartDate: 'desc' } },
      },
    })
    if (!p) throw new NotFoundException(`Property ${id} not found`)
    return serialize(p)
  }

  async create(data: PropertyCreateInput) {
    const created = await this.prisma.property.create({
      data: {
        buildingCode:         data.buildingCode,
        roomNumber:           data.roomNumber ?? null,
        name:                 data.name,
        category:             data.category,
        location:             data.location,
        status:               data.status,
        country:              data.country,
        prefecture:           data.prefecture ?? null,
        address:              data.address ?? null,
        structure:            data.structure ?? null,
        floorArea:            dec(data.floorArea),
        landArea:             dec(data.landArea),
        totalUnits:           data.totalUnits ?? null,
        ownedUnits:           data.ownedUnits ?? null,
        floors:               data.floors ?? null,
        constructionDate:     data.constructionDate ? new Date(data.constructionDate) : null,
        rightsType:           data.rightsType ?? null,
        managementType:       data.managementType ?? null,
        managementCompany:    data.managementCompany ?? null,
        personInCharge:       data.personInCharge ?? null,
        acquisitionDate:      data.acquisitionDate ? new Date(data.acquisitionDate) : null,
        purchasePrice:        dec(data.purchasePrice),
        acquisitionExpenses:  dec(data.acquisitionExpenses),
        acquisitionCostJpy:   dec(data.acquisitionCostJpy)!,
        sellerName:           data.sellerName ?? null,
        brokerageCompany:     data.brokerageCompany ?? null,
        acquisitionMemo:      data.acquisitionMemo ?? null,
        localCurrency:        data.localCurrency,
        exchangeRate:         dec(data.exchangeRate)!,
        acquisitionCostLocal: dec(data.acquisitionCostLocal),
        currentValuation:     dec(data.currentValuation),
        loanBalance:          dec(data.loanBalance),
        ownEquity:            dec(data.ownEquity),
        bookValue:            dec(data.bookValue),
        bookValueDate:        data.bookValueDate ? new Date(data.bookValueDate) : null,
        depreciationYearly:   dec(data.depreciationYearly),
        annualPropertyTax:    dec(data.annualPropertyTax),
        managementFeeMonthly: dec(data.managementFeeMonthly),
        remarks:              data.remarks ?? null,
        memo:                 data.memo ?? null,
      },
    })
    return serialize(created)
  }

  async update(id: string, data: PropertyUpdateInput) {
    await this.requireExists(id)
    const updated = await this.prisma.property.update({
      where: { id },
      data: {
        ...(data.buildingCode         !== undefined && { buildingCode: data.buildingCode }),
        ...(data.roomNumber           !== undefined && { roomNumber: data.roomNumber }),
        ...(data.name                 !== undefined && { name: data.name }),
        ...(data.category             !== undefined && { category: data.category }),
        ...(data.location             !== undefined && { location: data.location }),
        ...(data.status               !== undefined && { status: data.status }),
        ...(data.country              !== undefined && { country: data.country }),
        ...(data.prefecture           !== undefined && { prefecture: data.prefecture }),
        ...(data.address              !== undefined && { address: data.address }),
        ...(data.structure            !== undefined && { structure: data.structure }),
        ...(data.floorArea            !== undefined && { floorArea: dec(data.floorArea) }),
        ...(data.landArea             !== undefined && { landArea:  dec(data.landArea) }),
        ...(data.totalUnits           !== undefined && { totalUnits: data.totalUnits }),
        ...(data.ownedUnits           !== undefined && { ownedUnits: data.ownedUnits }),
        ...(data.floors               !== undefined && { floors: data.floors }),
        ...(data.constructionDate     !== undefined && { constructionDate: data.constructionDate ? new Date(data.constructionDate) : null }),
        ...(data.rightsType           !== undefined && { rightsType: data.rightsType }),
        ...(data.managementType       !== undefined && { managementType: data.managementType }),
        ...(data.managementCompany    !== undefined && { managementCompany: data.managementCompany }),
        ...(data.personInCharge       !== undefined && { personInCharge: data.personInCharge }),
        ...(data.acquisitionDate      !== undefined && { acquisitionDate: data.acquisitionDate ? new Date(data.acquisitionDate) : null }),
        ...(data.purchasePrice        !== undefined && { purchasePrice: dec(data.purchasePrice) }),
        ...(data.acquisitionExpenses  !== undefined && { acquisitionExpenses: dec(data.acquisitionExpenses) }),
        ...(data.acquisitionCostJpy   !== undefined && { acquisitionCostJpy: dec(data.acquisitionCostJpy)! }),
        ...(data.sellerName           !== undefined && { sellerName: data.sellerName }),
        ...(data.brokerageCompany     !== undefined && { brokerageCompany: data.brokerageCompany }),
        ...(data.acquisitionMemo      !== undefined && { acquisitionMemo: data.acquisitionMemo }),
        ...(data.localCurrency        !== undefined && { localCurrency: data.localCurrency }),
        ...(data.exchangeRate         !== undefined && { exchangeRate: dec(data.exchangeRate)! }),
        ...(data.acquisitionCostLocal !== undefined && { acquisitionCostLocal: dec(data.acquisitionCostLocal) }),
        ...(data.currentValuation     !== undefined && { currentValuation: dec(data.currentValuation) }),
        ...(data.loanBalance          !== undefined && { loanBalance: dec(data.loanBalance) }),
        ...(data.ownEquity            !== undefined && { ownEquity: dec(data.ownEquity) }),
        ...(data.bookValue            !== undefined && { bookValue: dec(data.bookValue) }),
        ...(data.bookValueDate        !== undefined && { bookValueDate: data.bookValueDate ? new Date(data.bookValueDate) : null }),
        ...(data.depreciationYearly   !== undefined && { depreciationYearly: dec(data.depreciationYearly) }),
        ...(data.annualPropertyTax    !== undefined && { annualPropertyTax: dec(data.annualPropertyTax) }),
        ...(data.managementFeeMonthly !== undefined && { managementFeeMonthly: dec(data.managementFeeMonthly) }),
        ...(data.remarks              !== undefined && { remarks: data.remarks }),
        ...(data.memo                 !== undefined && { memo: data.memo }),
      },
    })
    return serialize(updated)
  }

  async remove(id: string) {
    await this.requireExists(id)
    await this.prisma.property.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    return { id, deleted: true }
  }

  private async requireExists(id: string) {
    const exists = await this.prisma.property.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    })
    if (!exists) throw new NotFoundException(`Property ${id} not found`)
  }
}
