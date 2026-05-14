import { create } from 'zustand'
import { LeaseContract } from '../types'
import { mockLeases } from '../mock'

interface LeaseStore {
  leases: LeaseContract[]
  addLease: (l: Omit<LeaseContract, 'id'>) => void
  updateLease: (id: string, updates: Partial<LeaseContract>) => void
  deleteLease: (id: string) => void
  getLeasesByProperty: (propertyId: string) => LeaseContract[]
  getExpiringLeases: (withinDays: number) => LeaseContract[]
}

export const useLeaseStore = create<LeaseStore>((set, get) => ({
  leases: mockLeases,

  addLease: (l) => {
    const id = `lease-${Date.now()}`
    set(state => ({ leases: [...state.leases, { ...l, id }] }))
  },

  updateLease: (id, updates) => {
    set(state => ({
      leases: state.leases.map(l => l.id === id ? { ...l, ...updates } : l),
    }))
  },

  deleteLease: (id) => {
    set(state => ({ leases: state.leases.filter(l => l.id !== id) }))
  },

  getLeasesByProperty: (propertyId) =>
    get().leases.filter(l => l.propertyId === propertyId),

  getExpiringLeases: (withinDays) => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() + withinDays)
    return get().leases.filter(l => {
      if (l.status === '退去済' || l.status === '空室') return false
      const end = new Date(l.endDate)
      return end <= cutoff
    })
  },
}))
