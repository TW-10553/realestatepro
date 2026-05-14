import { create } from 'zustand'
import { MonthlyFinancial } from '../types'
import { mockFinancials } from '../mock'

interface FinancialStore {
  financials: MonthlyFinancial[]
  addFinancial: (f: Omit<MonthlyFinancial, 'id'>) => void
  updateFinancial: (id: string, updates: Partial<MonthlyFinancial>) => void
  getByProperty: (propertyId: string) => MonthlyFinancial[]
  getByPropertyYear: (propertyId: string, year: number) => MonthlyFinancial[]
  getByMonth: (year: number, month: number) => MonthlyFinancial[]
}

export const useFinancialStore = create<FinancialStore>((set, get) => ({
  financials: mockFinancials,

  addFinancial: (f) => {
    const id = `fin-${f.propertyId}-${f.year}-${f.month}`
    set(state => ({ financials: [...state.financials, { ...f, id }] }))
  },

  updateFinancial: (id, updates) => {
    set(state => ({
      financials: state.financials.map(f => f.id === id ? { ...f, ...updates } : f),
    }))
  },

  getByProperty: (propertyId) =>
    get().financials
      .filter(f => f.propertyId === propertyId)
      .sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month),

  getByPropertyYear: (propertyId, year) =>
    get().financials
      .filter(f => f.propertyId === propertyId && f.year === year)
      .sort((a, b) => a.month - b.month),

  getByMonth: (year, month) =>
    get().financials.filter(f => f.year === year && f.month === month),
}))
