import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import {
  LeaseCreateInput,
  LeaseUpdateInput,
  LeaseListQuery,
} from '@phase1/types'
import { dec, serialize } from '../common/decimal'

@Injectable()
export class LeasesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: LeaseListQuery) {
    const where: Record<string, unknown> = { deletedAt: null }
    if (q.propertyId) where.propertyId = q.propertyId
    if (q.status)     where.status = q.status

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lease.findMany({
        where,
        orderBy: [{ startDate: 'desc' }],
        take: q.take,
        skip: q.skip,
      }),
      this.prisma.lease.count({ where }),
    ])
    return { items: serialize(items), total, take: q.take, skip: q.skip }
  }

  async get(id: string) {
    const lease = await this.prisma.lease.findFirst({
      where: { id, deletedAt: null },
      include: { property: true },
    })
    if (!lease) throw new NotFoundException(`Lease ${id} not found`)
    return serialize(lease)
  }

  async create(data: LeaseCreateInput) {
    const created = await this.prisma.lease.create({
      data: {
        propertyId:         data.propertyId,
        tenantName:         data.tenantName ?? null,
        tenantType:         data.tenantType,
        unit:               data.unit ?? null,
        floorArea:          dec(data.floorArea),
        startDate:          new Date(data.startDate),
        endDate:            new Date(data.endDate),
        renewalNoticeDate:  data.renewalNoticeDate ? new Date(data.renewalNoticeDate) : null,
        monthlyRent:        dec(data.monthlyRent)!,
        commonAreaFee:      dec(data.commonAreaFee)!,
        managementTrustFee: dec(data.managementTrustFee)!,
        securityDeposit:    dec(data.securityDeposit)!,
        keyMoney:           dec(data.keyMoney)!,
        renewalFee:         dec(data.renewalFee),
        negotiatedRent:     dec(data.negotiatedRent),
        rentIncreaseAmount: dec(data.rentIncreaseAmount),
        rentIncreaseRate:   dec(data.rentIncreaseRate),
        guarantorCompany:   data.guarantorCompany ?? null,
        tenantPhone:        data.tenantPhone ?? null,
        tenantEmail:        data.tenantEmail ?? null,
        status:             data.status,
        contractFileKey:    data.contractFileKey ?? null,
        notes:              data.notes ?? null,
      },
    })
    return serialize(created)
  }

  async update(id: string, data: LeaseUpdateInput) {
    await this.requireExists(id)
    const updated = await this.prisma.lease.update({
      where: { id },
      data: {
        ...(data.tenantName         !== undefined && { tenantName: data.tenantName }),
        ...(data.tenantType         !== undefined && { tenantType: data.tenantType }),
        ...(data.unit               !== undefined && { unit: data.unit }),
        ...(data.floorArea          !== undefined && { floorArea: dec(data.floorArea) }),
        ...(data.startDate          !== undefined && { startDate: new Date(data.startDate) }),
        ...(data.endDate            !== undefined && { endDate: new Date(data.endDate) }),
        ...(data.renewalNoticeDate  !== undefined && { renewalNoticeDate: data.renewalNoticeDate ? new Date(data.renewalNoticeDate) : null }),
        ...(data.monthlyRent        !== undefined && { monthlyRent: dec(data.monthlyRent)! }),
        ...(data.commonAreaFee      !== undefined && { commonAreaFee: dec(data.commonAreaFee)! }),
        ...(data.managementTrustFee !== undefined && { managementTrustFee: dec(data.managementTrustFee)! }),
        ...(data.securityDeposit    !== undefined && { securityDeposit: dec(data.securityDeposit)! }),
        ...(data.keyMoney           !== undefined && { keyMoney: dec(data.keyMoney)! }),
        ...(data.renewalFee         !== undefined && { renewalFee: dec(data.renewalFee) }),
        ...(data.negotiatedRent     !== undefined && { negotiatedRent: dec(data.negotiatedRent) }),
        ...(data.rentIncreaseAmount !== undefined && { rentIncreaseAmount: dec(data.rentIncreaseAmount) }),
        ...(data.rentIncreaseRate   !== undefined && { rentIncreaseRate: dec(data.rentIncreaseRate) }),
        ...(data.guarantorCompany   !== undefined && { guarantorCompany: data.guarantorCompany }),
        ...(data.tenantPhone        !== undefined && { tenantPhone: data.tenantPhone }),
        ...(data.tenantEmail        !== undefined && { tenantEmail: data.tenantEmail }),
        ...(data.status             !== undefined && { status: data.status }),
        ...(data.contractFileKey    !== undefined && { contractFileKey: data.contractFileKey }),
        ...(data.notes              !== undefined && { notes: data.notes }),
      },
    })
    return serialize(updated)
  }

  async remove(id: string) {
    await this.requireExists(id)
    await this.prisma.lease.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    return { id, deleted: true }
  }

  private async requireExists(id: string) {
    const exists = await this.prisma.lease.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    })
    if (!exists) throw new NotFoundException(`Lease ${id} not found`)
  }
}
