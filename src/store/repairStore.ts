import { create } from 'zustand'
import { RepairRecord } from '../types'
import { mockRepairs } from '../mock'

interface RepairStore {
  repairs: RepairRecord[]
  addRepair: (r: Omit<RepairRecord, 'id'>) => void
  updateRepair: (id: string, updates: Partial<RepairRecord>) => void
  deleteRepair: (id: string) => void
  getByProperty: (propertyId: string) => RepairRecord[]
}

export const useRepairStore = create<RepairStore>((set, get) => ({
  repairs: mockRepairs,

  addRepair: (r) => {
    const id = `rep-${Date.now()}`
    set(state => ({ repairs: [...state.repairs, { ...r, id }] }))
  },

  updateRepair: (id, updates) => {
    set(state => ({
      repairs: state.repairs.map(r => r.id === id ? { ...r, ...updates } : r),
    }))
  },

  deleteRepair: (id) => {
    set(state => ({ repairs: state.repairs.filter(r => r.id !== id) }))
  },

  getByProperty: (propertyId) =>
    get().repairs
      .filter(r => r.propertyId === propertyId)
      .sort((a, b) => b.reportedDate.localeCompare(a.reportedDate)),
}))
