import { create } from 'zustand'
import { CurrencyDisplay } from '../types'

interface UIStore {
  currencyDisplay: CurrencyDisplay
  sidebarCollapsed: boolean
  setCurrencyDisplay: (mode: CurrencyDisplay) => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  currencyDisplay: '円',
  sidebarCollapsed: false,
  setCurrencyDisplay: (mode) => set({ currencyDisplay: mode }),
  toggleSidebar: () => set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}))
