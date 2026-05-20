import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AlertCircle, Building2, MapPin, Globe, Search, Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, type PropertyListItem } from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy, fmtUsd, isNewYork } from '@/utils/currency'

const STATUS_LABEL: Record<string, string> = {
  HOLDING: '保有中',
  HAS_VACANCY: '空室あり',
  SOLD: '売却済',
  RENOVATING: '改修中',
  PURCHASE_PLANNED: '購入予定',
  UNDER_REVIEW: '検討中',
  FOR_SALE: '売却検討中',
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  HOLDING: 'success',
  HAS_VACANCY: 'warning',
  SOLD: 'secondary',
  RENOVATING: 'destructive',
  PURCHASE_PLANNED: 'secondary',
  UNDER_REVIEW: 'secondary',
  FOR_SALE: 'warning',
}

export default function PropertiesPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<PropertyListItem[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [locFilter, setLocFilter] = useState<'all' | 'DOMESTIC' | 'OVERSEAS'>('all')

  useEffect(() => {
    api.properties().then((r) => setItems(r.items)).catch((e) => setErr(String(e)))
  }, [])

  const filtered = useMemo(() => items.filter((p) => {
    if (locFilter !== 'all' && p.location !== locFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return p.name.toLowerCase().includes(q)
        || (p.address ?? '').toLowerCase().includes(q)
        || (p.prefecture ?? '').toLowerCase().includes(q)
        || p.buildingCode.toLowerCase().includes(q)
    }
    return true
  }), [items, search, locFilter])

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="物件名・住所検索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 w-52 text-xs"
            />
          </div>
          {(['all', 'DOMESTIC', 'OVERSEAS'] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLocFilter(l)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                locFilter === l ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}
            >
              {l === 'all' ? '国内・海外' : l === 'DOMESTIC' ? '国内' : '海外'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-gray-500">{filtered.length} 件 / 全 {items.length} 件</div>
          <Button asChild size="sm" className="gap-1.5">
            <Link to="/properties/new"><Plus size={13} /> 新規登録</Link>
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <p className="text-sm text-gray-400">条件に一致する物件がありません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const ny = isNewYork(p.prefecture, p.country)
            const isUsd = p.localCurrency === 'USD'
            return (
              <Card key={p.id}
                className="cursor-pointer hover:shadow-md transition-shadow border-gray-200"
                onClick={() => navigate(`/properties/${p.id}`)}>
                <CardContent className="p-0">
                  <div className="p-4 border-b border-gray-50">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={10} className="text-gray-400 shrink-0" />
                          <p className="text-[10px] text-gray-500 truncate">
                            {p.prefecture ?? p.country} · {(p.address ?? '').slice(0, 32)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge variant={STATUS_VARIANT[p.status] ?? 'secondary'} className="text-[9px]">
                          {STATUS_LABEL[p.status] ?? p.status}
                        </Badge>
                        {ny && (
                          <span className="flex items-center gap-0.5 text-[9px] text-blue-600 font-medium">
                            <Globe size={9} /> NY · USD
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                      <Building2 size={10} className="shrink-0" />
                      <span>{p.category}</span>
                      {p.floorArea && <><span>·</span><span>{p.floorArea}㎡</span></>}
                      {p.totalUnits && <><span>·</span><span>全{p.totalUnits}戸</span></>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-gray-50">
                    <div className="p-3 text-center">
                      <p className="text-[9px] text-gray-400 mb-0.5">取得価格 (現地)</p>
                      <p className="text-xs font-bold text-gray-800">
                        {isUsd && p.acquisitionCostLocal != null
                          ? fmtUsd(p.acquisitionCostLocal)
                          : fmtJpy(p.acquisitionCostJpy)}
                      </p>
                      {isUsd && (
                        <p className="text-[9px] text-gray-400 mt-0.5">@ ¥{p.exchangeRate.toFixed(2)}</p>
                      )}
                    </div>
                    <div className="p-3 text-center">
                      <p className="text-[9px] text-gray-400 mb-0.5">JPY換算</p>
                      <p className="text-xs font-bold text-blue-700">{fmtJpy(p.acquisitionCostJpy)}</p>
                      {p.bookValue && (
                        <p className="text-[9px] text-gray-400 mt-0.5">簿価 {fmtJpy(p.bookValue)}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
