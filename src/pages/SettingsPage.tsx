import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/utils/cn'
import { CurrencyDisplay } from '@/types'

const USERS = [
  { name: '田中 智子', email: 'tanaka@example.com', role: '管理者', dept: '投資管理部', lastLogin: '2026-05-13' },
  { name: '佐々木 雄一', email: 'sasaki@example.com', role: 'PM担当', dept: 'PM事業部', lastLogin: '2026-05-12' },
  { name: '鈴木 建設', email: 'suzuki@partner.com', role: '閲覧者', dept: '外部業者', lastLogin: '2026-05-10' },
]

const ROLE_BADGE: Record<string, 'default' | 'secondary' | 'outline'> = {
  '管理者': 'default', 'PM担当': 'secondary', '閲覧者': 'outline',
}

export default function SettingsPage() {
  const { currencyDisplay, setCurrencyDisplay } = useUIStore()

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Currency display */}
      <Card>
        <CardHeader><CardTitle className="text-sm">表示設定</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs font-medium text-gray-700 mb-2">通貨表示</p>
            <div className="flex gap-2">
              {(['円', 'ドル', '両方'] as CurrencyDisplay[]).map(opt => (
                <button key={opt}
                  onClick={() => setCurrencyDisplay(opt)}
                  className={cn('px-4 py-2 rounded-md text-sm font-medium border transition-colors',
                    currencyDisplay === opt ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                  )}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-700 mb-2">デフォルト為替レート</p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">USD/JPY:</span>
              <span className="text-sm font-semibold">150.25</span>
              <span className="text-xs text-gray-400">（固定レート · 将来的にAPI連携予定）</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User permissions */}
      <Card>
        <CardHeader><CardTitle className="text-sm">ユーザー権限管理</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-xs">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['氏名','メールアドレス','部署','ロール','最終ログイン'].map(h => (
                  <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {USERS.map((u, i) => (
                <tr key={u.email} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2.5 font-medium">{u.name}</td>
                  <td className="px-4 py-2.5 text-gray-600">{u.email}</td>
                  <td className="px-4 py-2.5 text-gray-600">{u.dept}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={ROLE_BADGE[u.role]} className="text-[10px]">{u.role}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-500">{u.lastLogin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* System info */}
      <Card>
        <CardHeader><CardTitle className="text-sm">システム情報</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              ['バージョン', 'v1.0.0-MVP'],
              ['フェーズ', 'Phase 1 - 収益管理'],
              ['データ', 'ローカルダミーデータ（API統合準備済）'],
              ['フレームワーク', 'React 18 + TypeScript + Vite'],
              ['状態管理', 'Zustand'],
              ['UIライブラリ', 'shadcn/ui + Radix UI'],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <span className="text-gray-500 shrink-0">{k}:</span>
                <span className="font-medium text-gray-800">{v}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
