import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Globe } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api, type PropertyListItem } from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy, fmtUsd, isNewYork } from '@/utils/currency'

const TABS = ['概要', '購入情報', 'リース', '収益', '経費', '分析', '書類', '修繕', 'タスク'] as const
type Tab = typeof TABS[number]

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [p, setP] = useState<PropertyListItem | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('概要')

  useEffect(() => {
    if (!id) return
    api.property(id).then(setP).catch((e) => setErr(String(e)))
  }, [id])

  if (err) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-4 flex items-center gap-2 text-red-700">
          <AlertCircle size={16} />
          <p className="text-xs">{err}</p>
        </CardContent>
      </Card>
    )
  }
  if (!p) return <div className="text-sm text-gray-500">読み込み中...</div>

  const ny = isNewYork(p.prefecture, p.country)
  const isUsd = p.localCurrency === 'USD'

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/properties" className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1">
          <ArrowLeft size={12} /> 物件一覧
        </Link>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-gray-900 truncate">{p.name}</h1>
          <p className="text-xs text-gray-500">
            {p.buildingCode} · {p.roomNumber ?? '—'} · {p.prefecture ?? p.country}
            {p.address && ` · ${p.address}`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {ny && <Badge variant="secondary" className="gap-1"><Globe size={10} /> NY · USD</Badge>}
          <Badge variant="success">{p.status}</Badge>
        </div>
      </div>

      <div className="border-b border-gray-200">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn('px-3 py-1.5 text-xs font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
                tab === t ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700')}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === '概要' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Card><CardContent className="p-4 space-y-2">
            <h2 className="text-sm font-semibold text-gray-800">基本情報</h2>
            <Row label="物件名"      value={p.name} />
            <Row label="棟NO / 部屋" value={`${p.buildingCode} / ${p.roomNumber ?? '—'}`} />
            <Row label="種別"        value={p.category} />
            <Row label="所在地"      value={`${p.prefecture ?? '—'} (${p.country})`} />
            <Row label="住所"        value={p.address ?? '—'} />
            <Row label="床面積"      value={p.floorArea ? `${p.floorArea} ㎡` : '—'} />
            <Row label="総戸数"      value={p.totalUnits ? `${p.totalUnits} 戸` : '—'} />
            <Row label="管理会社"    value={p.managementCompany ?? '—'} />
          </CardContent></Card>

          <Card><CardContent className="p-4 space-y-2">
            <h2 className="text-sm font-semibold text-gray-800">金額情報</h2>
            <Row label="通貨" value={p.localCurrency} />
            {isUsd && (
              <>
                <Row label="USD/JPY レート" value={`¥${p.exchangeRate.toFixed(2)}`} />
                <Row label="取得額 (現地)"  value={p.acquisitionCostLocal != null ? fmtUsd(p.acquisitionCostLocal) : '—'} highlight />
              </>
            )}
            <Row label="取得額 (JPY)" value={fmtJpy(p.acquisitionCostJpy)} highlight />
            <Row label="簿価 (JPY)"   value={fmtJpy(p.bookValue)} />
            {isUsd && p.acquisitionCostLocal != null && (
              <p className="text-[10px] text-blue-700 bg-blue-50 rounded px-2 py-1.5 mt-2">
                ※ NY物件のため USD 建て。JPY 換算 = {fmtUsd(p.acquisitionCostLocal)} × ¥{p.exchangeRate.toFixed(2)} = {fmtJpy(p.acquisitionCostJpy)}
              </p>
            )}
          </CardContent></Card>
        </div>
      )}

      {tab !== '概要' && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-gray-500">「{tab}」タブはまだ未実装です</p>
            <p className="text-[11px] text-gray-400 mt-1">(Phase 2 で個別 API エンドポイントに接続予定)</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-gray-500">{label}</span>
      <span className={cn('font-medium', highlight ? 'text-gray-900' : 'text-gray-700')}>{value}</span>
    </div>
  )
}
