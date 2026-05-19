import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Building2, TrendingUp, FileText,
  FolderOpen, BarChart3, Settings, ChevronLeft, ChevronRight, Upload,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { useUIStore } from '@/store/uiStore'

/**
 * Sidebar nav reflects skills.md §"Priority modules". Modules deferred
 * to Phase 2+ (vacancies, repairs as top-level, reports, notifications)
 * are intentionally absent.
 */
const NAV = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'ダッシュボード' },
  { to: '/portfolio',  icon: BarChart3,       label: 'ポートフォリオ (live)' },
  { to: '/properties', icon: Building2,       label: '物件管理' },
  { to: '/leases',     icon: FileText,        label: 'リース契約' },
  { to: '/revenue',    icon: TrendingUp,      label: '収益・経費' },
  { to: '/analytics',  icon: BarChart3,       label: '利回り分析' },
  { to: '/documents',  icon: FolderOpen,      label: 'ドキュメント' },
  { to: '/import',     icon: Upload,          label: 'CSV取込・出力' },
  { to: '/settings',   icon: Settings,        label: '設定' },
]

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const location = useLocation()

  return (
    <aside className={cn(
      'flex flex-col bg-slate-900 text-white transition-all duration-200 shrink-0',
      sidebarCollapsed ? 'w-14' : 'w-56'
    )}>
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

      <nav className="flex-1 py-3 space-y-0.5 px-1.5 overflow-y-auto">
        {NAV.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/')
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-2.5 px-2 py-2 rounded-md text-xs font-medium transition-colors',
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              )}
              title={sidebarCollapsed ? label : undefined}
            >
              <Icon size={15} className="shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {!sidebarCollapsed && (
        <div className="px-3 py-3 border-t border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-[10px] font-bold shrink-0">管</div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">管理者</p>
              <p className="text-[10px] text-slate-400 truncate">admin@phase1.local</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
