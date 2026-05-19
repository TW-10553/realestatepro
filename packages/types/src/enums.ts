import { z } from 'zod'

export const UserRole = z.enum(['admin', 'asset_manager', 'pm', 'viewer'])
export type UserRole = z.infer<typeof UserRole>

export const CurrencyCode = z.enum(['JPY', 'USD', 'AUD', 'THB', 'EUR', 'SGD'])
export type CurrencyCode = z.infer<typeof CurrencyCode>

export const PropertyCategory = z.enum([
  'KUBUN_MANSION',
  'ITTO_MANSION',
  'KODATE',
  'TENPO',
  'JIMUSHO',
  'HOTEL_CONDO',
  'SHAIN_RYO',
])
export type PropertyCategory = z.infer<typeof PropertyCategory>

export const PropertyLocation = z.enum(['DOMESTIC', 'OVERSEAS'])
export type PropertyLocation = z.infer<typeof PropertyLocation>

export const PropertyStatus = z.enum([
  'HOLDING',
  'HAS_VACANCY',
  'SOLD',
  'RENOVATING',
  'PURCHASE_PLANNED',
  'UNDER_REVIEW',
  'FOR_SALE',
])
export type PropertyStatus = z.infer<typeof PropertyStatus>

export const PropertyStructure = z.enum([
  'RC',
  'SRC',
  'WOOD',
  'STEEL',
  'LIGHT_STEEL',
  'OTHER',
])
export type PropertyStructure = z.infer<typeof PropertyStructure>

export const RightsType = z.enum([
  'OWNERSHIP',
  'SECTIONAL',
  'LEASEHOLD',
  'FIXED_TERM_LEASEHOLD',
])
export type RightsType = z.infer<typeof RightsType>

export const ManagementType = z.enum(['SELF', 'OUTSOURCED', 'HOTEL', 'SUBLEASE'])
export type ManagementType = z.infer<typeof ManagementType>

export const LeaseStatus = z.enum([
  'ACTIVE',
  'MOVE_OUT_PLANNED',
  'MOVED_OUT',
  'VACANT',
  'NEGOTIATING',
  'APPLIED',
  'CONFIRMED',
  'CORPORATE_HOUSING',
])
export type LeaseStatus = z.infer<typeof LeaseStatus>

export const TenantType = z.enum(['INDIVIDUAL', 'CORPORATE'])
export type TenantType = z.infer<typeof TenantType>

export const RepairCategory = z.enum([
  'EQUIPMENT_REPAIR',
  'EXTERIOR_ROOF',
  'INTERIOR',
  'EQUIPMENT_REPLACE',
  'CLEANING',
  'EMERGENCY',
  'OTHER',
])
export type RepairCategory = z.infer<typeof RepairCategory>

export const RepairStatus = z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
export type RepairStatus = z.infer<typeof RepairStatus>
