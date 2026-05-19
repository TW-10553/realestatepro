/**
 * Tiny fetch wrapper around the NestJS API.
 * Phase C will replace this with TanStack Query + auto-typed client.
 */
// Default to a relative `/api` so requests go through Vite's dev proxy
// (configured in vite.config.ts). Override with VITE_API_URL only if
// you really need to hit the API directly (and have proxy bypass set up).
const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${path}`)
  return res.json() as Promise<T>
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
  floorArea: number | null
  totalUnits: number | null
  managementCompany: string | null
  localCurrency: string
  exchangeRate: number
  acquisitionCostLocal: number | null
  acquisitionCostJpy: number
  bookValue: number | null
}

export interface PropertyListResponse {
  items: PropertyListItem[]
  total: number
  take: number
  skip: number
}

export const api = {
  health:     ()                              => request<{ ok: boolean; ts: string }>('/health'),
  dashboard:  (year?: number)                 => request<DashboardKpi>(`/yield/dashboard${year ? `?year=${year}` : ''}`),
  portfolio:  (year?: number)                 => request<YieldPortfolio>(`/yield/portfolio${year ? `?year=${year}` : ''}`),
  properties: ()                              => request<PropertyListResponse>('/properties'),
  property:   (id: string)                    => request<PropertyListItem>(`/properties/${id}`),
}
