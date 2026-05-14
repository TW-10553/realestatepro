import { Bell, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useUIStore } from '@/store/uiStore'
import { useNotificationStore } from '@/store/notificationStore'
import { cn } from '@/utils/cn'
import { CurrencyDisplay } from '@/types'

const CURRENCY_OPTIONS: CurrencyDisplay[] = ['円', 'ドル', '両方']

export function Header({ title }: { title: string }) {
  const { currencyDisplay, setCurrencyDisplay } = useUIStore()
  const { unreadCount } = useNotificationStore()
  const navigate = useNavigate()
  const unread = unreadCount()

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center px-5 gap-4 shrink-0">
      <h1 className="text-sm font-semibold text-gray-800 flex-1 truncate">{title}</h1>

      {/* Search placeholder */}
      <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 w-52">
        <Search size={13} className="text-gray-400 shrink-0" />
        <span className="text-xs text-gray-400">検索...</span>
      </div>

      {/* Currency toggle */}
      <div className="flex items-center gap-0.5 bg-gray-100 rounded-md p-0.5">
        {CURRENCY_OPTIONS.map(opt => (
          <button
            key={opt}
            onClick={() => setCurrencyDisplay(opt)}
            className={cn(
              'px-2.5 py-1 rounded text-xs font-medium transition-colors',
              currencyDisplay === opt
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            )}
          >
            {opt}
          </button>
        ))}
      </div>

      {/* Notifications */}
      <button
        onClick={() => navigate('/notifications')}
        className="relative p-1.5 rounded-md hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>

      {/* Avatar */}
      <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
        管
      </div>
    </header>
  )
}
