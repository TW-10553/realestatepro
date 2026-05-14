import { create } from 'zustand'
import { Property } from '../types'
import { mockProperties } from '../mock'

interface PropertyStore {
  properties: Property[]
  addProperty: (p: Omit<Property, 'id'>) => string
  updateProperty: (id: string, updates: Partial<Property>) => void
  deleteProperty: (id: string) => void
  getProperty: (id: string) => Property | undefined
}

export const usePropertyStore = create<PropertyStore>((set, get) => ({
  properties: mockProperties,

  addProperty: (p) => {
    const id = `prop-${Date.now()}`
    set(state => ({ properties: [...state.properties, { ...p, id }] }))
    return id
  },

  updateProperty: (id, updates) => {
    set(state => ({
      properties: state.properties.map(p => p.id === id ? { ...p, ...updates } : p),
    }))
  },

  deleteProperty: (id) => {
    set(state => ({ properties: state.properties.filter(p => p.id !== id) }))
  },

  getProperty: (id) => get().properties.find(p => p.id === id),
}))
