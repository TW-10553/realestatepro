/**
 * Tiny fetch wrapper around the NestJS API.
 * Phase C will replace this with TanStack Query + auto-typed client.
 */
// Default to a relative `/api` so requests go through Vite's dev proxy
// (configured in vite.config.ts). Override with VITE_API_URL only if
// you really need to hit the API directly (and have proxy bypass set up).
const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText}: ${path}${body ? ` — ${body}` : ''}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export interface PropertyCreatePayload {
  buildingCode: string
  roomNumber?: string | null
  name: string
  category: string
  location: 'DOMESTIC' | 'OVERSEAS'
  status?: string
  country?: string
  prefecture?: string | null
  address?: string | null
  // Physical
  structure?: string | null
  floorArea?: number | null
  landArea?: number | null
  totalUnits?: number | null
  ownedUnits?: number | null
  floors?: number | null
  constructionDate?: string | null
  rightsType?: string | null
  // Management
  managementType?: string | null
  managementCompany?: string | null
  personInCharge?: string | null
  // Purchase
  acquisitionDate?: string | null
  purchasePrice?: number | null
  acquisitionExpenses?: number | null
  sellerName?: string | null
  brokerageCompany?: string | null
  acquisitionMemo?: string | null
  // Money
  localCurrency?: string
  exchangeRate?: number
  acquisitionCostLocal?: number | null
  acquisitionCostJpy: number
  bookValue?: number | null
  annualPropertyTax?: number | null
  managementFeeMonthly?: number | null
  memo?: string | null
}

/** Initial lease, created right after the property in the same registration flow. */
export interface LeaseCreatePayload {
  propertyId: string
  tenantName?: string | null
  tenantType?: 'INDIVIDUAL' | 'CORPORATE'
  startDate: string
  endDate: string
  monthlyRent: number
  commonAreaFee?: number       // 共益費・管理費 (入居者負担分)
  managementTrustFee?: number  // 管理委託料 (オーナー側経費)
  securityDeposit?: number     // 敷金
  keyMoney?: number            // 礼金
  renewalFee?: number | null   // 更新料
  guarantorCompany?: string | null  // 保証会社
  tenantPhone?: string | null
  tenantEmail?: string | null
  contractFileKey?: string | null   // 契約書 (Phase 2: object-storage key)
  status?: string
  notes?: string | null
}

/** First-month financial snapshot, created right after the property. */
export interface MonthlyFinancialPayload {
  propertyId: string
  year: number
  month: number
  rentalIncome?: number
  managementFee?: number
  managementTrustFee?: number
  repairFee?: number
  insuranceFee?: number
  propertyTax?: number
  cityPlanningTax?: number
  hoaFee?: number
  otherExpenses?: number
  daysInPeriod?: number | null
  occupiedDays?: number | null
}

export interface DashboardKpi {
  propertyCount: number
  occupiedLeases: number
  vacantCount: number
  leasesExpiringIn60Days: number
  monthlyRentIncome: number
  annualRent: number
  totalAcquisitionCost: number
  totalBookValue: number
  avgGrossYield: number | null
  avgBookYield: number | null
  avgNoiYield: number | null
  totalNoi: number
  totalCashFlow: number
}

export interface YieldRow {
  propertyId: string
  buildingCode: string
  roomNumber: string | null
  name: string
  country: string
  prefecture: string | null
  localCurrency: string
  exchangeRate: number
  acquisitionCostLocal: number | null
  acquisitionCostJpy: number
  bookValue: number | null
  annualRent: number
  annualNoi: number | null
  annualCashFlow: number | null
  grossYield: number | null
  bookYield: number | null
  noiYield: number | null
  realYield: number | null
  ccr: number | null
  occupancyRate: number | null
}

export interface YieldPortfolio {
  items: YieldRow[]
  totals: {
    acquisitionCostJpy: number
    bookValue: number
    annualRent: number
    annualNoi: number
    annualCashFlow: number
    avgGrossYield: number | null
    avgBookYield: number | null
    avgNoiYield: number | null
  }
}

export interface PropertyListItem {
  id: string
  buildingCode: string
  roomNumber: string | null
  name: string
  category: string
  location: string
  status: string
  country: string
  prefecture: string | null
  address: string | null
  // Physical
  structure: string | null
  floorArea: number | null
  landArea: number | null
  totalUnits: number | null
  ownedUnits: number | null
  floors: number | null
  constructionDate: string | null
  rightsType: string | null
  // Management
  managementType: string | null
  managementCompany: string | null
  personInCharge: string | null
  // Purchase
  acquisitionDate: string | null
  purchasePrice: number | null
  acquisitionExpenses: number | null
  sellerName: string | null
  brokerageCompany: string | null
  acquisitionMemo: string | null
  // Money
  localCurrency: string
  exchangeRate: number
  acquisitionCostLocal: number | null
  acquisitionCostJpy: number
  bookValue: number | null
  currentValuation: number | null
  // Free text
  memo: string | null
  remarks: string | null
}

export interface PropertyListResponse {
  items: PropertyListItem[]
  total: number
  take: number
  skip: number
}

export interface LeaseRow {
  id: string
  tenantName: string | null
  tenantType: string
  startDate: string
  endDate: string
  monthlyRent: number
  commonAreaFee: number
  managementTrustFee: number
  securityDeposit: number
  keyMoney: number
  renewalFee: number | null
  guarantorCompany: string | null
  tenantPhone: string | null
  tenantEmail: string | null
  status: string
  notes: string | null
}

export interface MonthlyFinancialRow {
  id: string
  propertyId: string
  year: number
  month: number
  rentalIncome: number
  managementFee: number
  managementTrustFee: number
  repairFee: number
  insuranceFee: number
  propertyTax: number
  cityPlanningTax: number
  hoaFee: number
  otherExpenses: number
  occupiedDays: number | null
  daysInPeriod: number | null
}

export interface YieldDetail {
  propertyId: string
  buildingCode: string
  roomNumber: string | null
  name: string
  country: string
  prefecture: string | null
  localCurrency: string
  exchangeRate: number
  acquisitionCostLocal: number | null
  acquisitionCostJpy: number
  bookValue: number | null
  annualRent: number
  annualNoi: number | null
  annualCashFlow: number | null
  grossYield: number | null
  bookYield: number | null
  noiYield: number | null
  realYield: number | null
  ccr: number | null
  occupancyRate: number | null
}

export const api = {
  health:     ()                              => request<{ ok: boolean; ts: string }>('/health'),
  dashboard:  (year?: number)                 => request<DashboardKpi>(`/yield/dashboard${year ? `?year=${year}` : ''}`),
  portfolio:  (year?: number)                 => request<YieldPortfolio>(`/yield/portfolio${year ? `?year=${year}` : ''}`),
  properties: ()                              => request<PropertyListResponse>('/properties'),
  property:   (id: string)                    => request<PropertyListItem & { leases?: LeaseRow[] }>(`/properties/${id}`),
  yieldForProperty: (id: string, year?: number) => request<YieldDetail>(`/yield/property/${id}${year ? `?year=${year}` : ''}`),
  monthlyFinancials: (propertyId: string, year: number) =>
    request<MonthlyFinancialRow[]>(`/monthly-financials/property/${propertyId}/year/${year}`),
  createProperty: (data: PropertyCreatePayload) =>
    request<PropertyListItem>('/properties', { method: 'POST', body: JSON.stringify(data) }),
  updateProperty: (id: string, data: Partial<PropertyCreatePayload>) =>
    request<PropertyListItem>(`/properties/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteProperty: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/properties/${id}`, { method: 'DELETE' }),
  createLease: (data: LeaseCreatePayload) =>
    request<LeaseRow>('/leases', { method: 'POST', body: JSON.stringify(data) }),
  upsertMonthlyFinancial: (data: MonthlyFinancialPayload) =>
    request<MonthlyFinancialRow>('/monthly-financials', { method: 'POST', body: JSON.stringify(data) }),
}
