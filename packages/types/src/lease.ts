import { z } from 'zod'
import { LeaseStatus, TenantType } from './enums'

const money = z.coerce.number().nonnegative()

export const LeaseCreateInput = z.object({
  propertyId:           z.string().min(1),
  tenantName:           z.string().optional().nullable(),
  tenantType:           TenantType.default('INDIVIDUAL'),
  unit:                 z.string().optional().nullable(),
  floorArea:            money.optional().nullable(),
  startDate:            z.string().date(),
  endDate:              z.string().date(),
  renewalNoticeDate:    z.string().date().optional().nullable(),

  monthlyRent:          money,
  commonAreaFee:        money.default(0),
  managementTrustFee:   money.default(0),
  securityDeposit:      money.default(0),
  keyMoney:             money.default(0),
  renewalFee:           money.optional().nullable(),

  negotiatedRent:       money.optional().nullable(),
  rentIncreaseAmount:   money.optional().nullable(),
  rentIncreaseRate:     z.coerce.number().optional().nullable(),

  guarantorCompany:     z.string().optional().nullable(),
  tenantPhone:          z.string().optional().nullable(),
  tenantEmail:          z.string().email().optional().nullable(),

  status:               LeaseStatus.default('ACTIVE'),
  contractFileKey:      z.string().optional().nullable(),
  notes:                z.string().optional().nullable(),
})
export type LeaseCreateInput = z.infer<typeof LeaseCreateInput>

export const LeaseUpdateInput = LeaseCreateInput.partial()
export type LeaseUpdateInput = z.infer<typeof LeaseUpdateInput>

export const LeaseListQuery = z.object({
  propertyId: z.string().optional(),
  status:     LeaseStatus.optional(),
  take:       z.coerce.number().int().positive().max(200).default(50),
  skip:       z.coerce.number().int().nonnegative().default(0),
})
export type LeaseListQuery = z.infer<typeof LeaseListQuery>
