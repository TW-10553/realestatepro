import { create } from 'zustand'
import { PropertyTask } from '../types'
import { mockTasks } from '../mock'

interface TaskStore {
  tasks: PropertyTask[]
  addTask: (t: Omit<PropertyTask, 'id' | 'createdAt'>) => string
  updateTask: (id: string, updates: Partial<PropertyTask>) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
  getByProperty: (propertyId: string) => PropertyTask[]
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: mockTasks,

  addTask: (t) => {
    const id = `task-${Date.now()}`
    const createdAt = new Date().toISOString().split('T')[0]
    set(state => ({ tasks: [...state.tasks, { ...t, id, createdAt }] }))
    return id
  },

  updateTask: (id, updates) => {
    set(state => ({
      tasks: state.tasks.map(t => t.id === id ? { ...t, ...updates } : t),
    }))
  },

  toggleTask: (id) => {
    set(state => ({
      tasks: state.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t),
    }))
  },

  deleteTask: (id) => {
    set(state => ({ tasks: state.tasks.filter(t => t.id !== id) }))
  },

  getByProperty: (propertyId) =>
    get().tasks
      .filter(t => t.propertyId === propertyId)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
        return a.createdAt.localeCompare(b.createdAt)
      }),
}))
