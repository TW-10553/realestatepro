import { create } from 'zustand'
import { AppNotification } from '../types'
import { mockNotifications } from '../mock'

interface NotificationStore {
  notifications: AppNotification[]
  markRead: (id: string) => void
  markAllRead: () => void
  unreadCount: () => number
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: mockNotifications,

  markRead: (id) => {
    set(state => ({
      notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n),
    }))
  },

  markAllRead: () => {
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
    }))
  },

  unreadCount: () => get().notifications.filter(n => !n.read).length,
}))
