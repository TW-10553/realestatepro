import { create } from 'zustand'
import { VacancyRecord } from '../types'
import { mockVacancies } from '../mock'

interface VacancyStore {
  vacancies: VacancyRecord[]
  addVacancy: (v: Omit<VacancyRecord, 'id'>) => string
  updateVacancy: (id: string, updates: Partial<VacancyRecord>) => void
  deleteVacancy: (id: string) => void
  getByProperty: (propertyId: string) => VacancyRecord[]
}

export const useVacancyStore = create<VacancyStore>((set, get) => ({
  vacancies: mockVacancies,

  addVacancy: (v) => {
    const id = `vac-${Date.now()}`
    set(state => ({ vacancies: [...state.vacancies, { ...v, id }] }))
    return id
  },

  updateVacancy: (id, updates) => {
    set(state => ({
      vacancies: state.vacancies.map(v => v.id === id ? { ...v, ...updates } : v),
    }))
  },

  deleteVacancy: (id) => {
    set(state => ({ vacancies: state.vacancies.filter(v => v.id !== id) }))
  },

  getByProperty: (propertyId) =>
    get().vacancies
      .filter(v => v.propertyId === propertyId)
      .sort((a, b) => b.vacancyStartDate.localeCompare(a.vacancyStartDate)),
}))
