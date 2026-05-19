import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':     'ダッシュボード',
  '/properties':    '物件管理',
  '/revenue':       '収益管理',
  '/leases':        'リース契約',
  '/repairs':       '修繕履歴',
  '/documents':     'ドキュメント',
  '/analytics':     '収益分析',
  '/notifications': '通知',
  '/settings':      '設定',
}

function resolveTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  const base = '/' + pathname.split('/')[1]
  return PAGE_TITLES[base] ?? 'ページ'
}

export function MainLayout() {
  const location = useLocation()
  const title = resolveTitle(location.pathname)

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Header title={title} />
        <main className="flex-1 overflow-auto p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
