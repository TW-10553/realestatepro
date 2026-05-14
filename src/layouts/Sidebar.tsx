import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Building2, TrendingUp, FileText, Wrench,
  FolderOpen, BarChart3, Bell, Settings, ChevronLeft, ChevronRight,
  Home, ClipboardList, Upload,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { useUIStore } from '@/store/uiStore'
import { useNotificationStore } from '@/store/notificationStore'

const NAV = [
  { to: '/dashboard',      icon: LayoutDashboard, label: 'ダッシュボード' },
  { to: '/properties',     icon: Building2,        label: '物件管理' },
  { to: '/revenue',        icon: TrendingUp,       label: '収益管理' },
  { to: '/leases',         icon: FileText,         label: 'リース契約' },
  { to: '/vacancies',      icon: Home,             label: '空室管理' },
  { to: '/repairs',        icon: Wrench,           label: '修繕履歴' },
  { to: '/documents',      icon: FolderOpen,       label: 'ドキュメント' },
  { to: '/analytics',      icon: BarChart3,        label: '分析' },
  { to: '/reports',        icon: ClipboardList,    label: 'レポート' },
  { to: '/import',         icon: Upload,           label: 'インポート' },
  { to: '/notifications',  icon: Bell,             label: '通知', badge: true },
  { to: '/settings',       icon: Settings,         label: '設定' },
]

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const { unreadCount } = useNotificationStore()
  const location = useLocation()
  const unread = unreadCount()

  return (
    <aside className={cn(
      'flex flex-col bg-slate-900 text-white transition-all duration-200 shrink-0',
      sidebarCollapsed ? 'w-14' : 'w-56'
    )}>
      {/* Logo */}
      <div className="flex items-center h-14 px-3 border-b border-slate-700 gap-2">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center shrink-0">
              <Building2 size={14} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight truncate">不動産管理</p>
              <p className="text-[9px] text-slate-400 leading-tight">Property Management</p>
            </div>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors shrink-0"
        >
          {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 space-y-0.5 px-1.5 overflow-y-auto">
        {NAV.map(({ to, icon: Icon, label, badge }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/')
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-2.5 px-2 py-2 rounded-md text-xs font-medium transition-colors relative',
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              )}
              title={sidebarCollapsed ? label : undefined}
            >
              <Icon size={15} className="shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{label}</span>}
              {badge && unread > 0 && (
                <span className={cn(
                  'flex items-center justify-center rounded-full bg-red-500 text-white font-bold leading-none',
                  sidebarCollapsed
                    ? 'absolute top-1 right-1 w-3.5 h-3.5 text-[8px]'
                    : 'ml-auto min-w-[18px] h-[18px] px-1 text-[10px]'
                )}>
                  {unread}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      {!sidebarCollapsed && (
        <div className="px-3 py-3 border-t border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-[10px] font-bold shrink-0">管</div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">管理者</p>
              <p className="text-[10px] text-slate-400 truncate">admin@example.com</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
