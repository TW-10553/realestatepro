import { z } from 'zod'
import {
  PropertyCategory,
  PropertyLocation,
  PropertyStatus,
  PropertyStructure,
  RightsType,
  ManagementType,
  CurrencyCode,
} from './enums'

const money = z.coerce.number().nonnegative()

export const PropertyCreateInput = z.object({
  buildingCode:          z.string().min(1).max(64),
  roomNumber:            z.string().max(32).optional().nullable(),
  name:                  z.string().min(1).max(256),
  category:              PropertyCategory,
  location:              PropertyLocation,
  status:                PropertyStatus.default('HOLDING'),

  country:               z.string().default('日本'),
  prefecture:            z.string().optional().nullable(),
  address:               z.string().optional().nullable(),

  structure:             PropertyStructure.optional().nullable(),
  floorArea:             money.optional().nullable(),
  landArea:              money.optional().nullable(),
  totalUnits:            z.number().int().nonnegative().optional().nullable(),
  ownedUnits:            z.number().int().nonnegative().optional().nullable(),
  floors:                z.number().int().nonnegative().optional().nullable(),
  constructionDate:      z.string().date().optional().nullable(),
  rightsType:            RightsType.optional().nullable(),

  managementType:        ManagementType.optional().nullable(),
  managementCompany:     z.string().optional().nullable(),
  personInCharge:        z.string().optional().nullable(),

  acquisitionDate:       z.string().date().optional().nullable(),
  purchasePrice:         money.optional().nullable(),
  acquisitionExpenses:   money.optional().nullable(),
  acquisitionCostJpy:    money,
  sellerName:            z.string().optional().nullable(),
  brokerageCompany:      z.string().optional().nullable(),
  acquisitionMemo:       z.string().optional().nullable(),

  localCurrency:         CurrencyCode.default('JPY'),
  exchangeRate:          z.coerce.number().positive().default(1),
  acquisitionCostLocal:  money.optional().nullable(),

  currentValuation:      money.optional().nullable(),
  loanBalance:           money.optional().nullable(),
  ownEquity:             money.optional().nullable(),
  bookValue:             money.optional().nullable(),
  bookValueDate:         z.string().date().optional().nullable(),
  depreciationYearly:    money.optional().nullable(),
  annualPropertyTax:     money.optional().nullable(),
  managementFeeMonthly:  money.optional().nullable(),

  remarks:               z.string().optional().nullable(),
  memo:                  z.string().optional().nullable(),
})
export type PropertyCreateInput = z.infer<typeof PropertyCreateInput>

export const PropertyUpdateInput = PropertyCreateInput.partial()
export type PropertyUpdateInput = z.infer<typeof PropertyUpdateInput>

export const PropertyListQuery = z.object({
  status:    PropertyStatus.optional(),
  category:  PropertyCategory.optional(),
  location:  PropertyLocation.optional(),
  search:    z.string().optional(),
  take:      z.coerce.number().int().positive().max(200).default(50),
  skip:      z.coerce.number().int().nonnegative().default(0),
})
export type PropertyListQuery = z.infer<typeof PropertyListQuery>
