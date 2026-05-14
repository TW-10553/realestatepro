import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, MapPin, Building2, Globe } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { useLeaseStore } from '@/store/leaseStore'
import { calcMonthlyNOI, calcMonthlyTotalIncome } from '@/utils/calculators'
import { fmtJPY, fmtPct } from '@/utils/formatters'
import { PropertyCategory, PropertyStatus } from '@/types'
import { cn } from '@/utils/cn'

const STATUS_BADGE: Record<PropertyStatus, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  '保有中':  'success',
  '空室あり': 'warning',
  '売却済':  'secondary',
  '改修中':  'destructive',
  '購入予定': 'secondary',
  '検討中':  'secondary',
}


export default function PropertiesPage() {
  const navigate = useNavigate()
  const { properties } = usePropertyStore()
  const { financials } = useFinancialStore()
  const { leases } = useLeaseStore()
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState<PropertyCategory | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all')
  const [locFilter, setLocFilter] = useState<'all' | '国内' | '海外'>('all')

  const filtered = useMemo(() => {
    return properties.filter(p => {
      if (catFilter !== 'all' && p.category !== catFilter) return false
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (locFilter !== 'all' && p.location !== locFilter) return false
      if (search) {
        const q = search.toLowerCase()
        return p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.prefecture.toLowerCase().includes(q)
      }
      return true
    })
  }, [properties, search, catFilter, statusFilter, locFilter])

  function getNetYield(propertyId: string, acqCost: number) {
    const pFin = financials.filter(f => f.propertyId === propertyId)
    if (pFin.length === 0 || acqCost === 0) return 0
    const annualNOI = pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12
    return (annualNOI / acqCost) * 100
  }

  function getMonthlyIncome(propertyId: string) {
    const recent = financials.filter(f => f.propertyId === propertyId && f.year === 2026 && f.month === 4)
    return recent.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
  }

  function getActiveLeases(propertyId: string) {
    return leases.filter(l => l.propertyId === propertyId && l.status === '契約中').length
  }

  const usedCategories = [...new Set(properties.map(p => p.category))]

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="物件名・住所検索..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-8 w-52 text-xs"
            />
          </div>

          {/* Status filter */}
          {(['all', '保有中', '空室あり', '改修中', '売却済'] as const).map(s => (
            <button key={s}
              onClick={() => setStatusFilter(s)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              )}>
              {s === 'all' ? 'すべて' : s}
            </button>
          ))}

          {/* Location filter */}
          {(['all', '国内', '海外'] as const).map(l => (
            <button key={l}
              onClick={() => setLocFilter(l)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                locFilter === l ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              )}>
              {l === 'all' ? '国内・海外' : l}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={() => navigate('/properties/new')} className="gap-1.5">
          <Plus size={14} /> 物件登録
        </Button>
      </div>

      {/* Category filter chips */}
      <div className="flex gap-1.5 flex-wrap">
        <button
          onClick={() => setCatFilter('all')}
          className={cn('px-2.5 py-1 rounded text-xs font-medium border transition-colors',
            catFilter === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
          )}>
          全種別
        </button>
        {usedCategories.map(cat => (
          <button key={cat}
            onClick={() => setCatFilter(cat)}
            className={cn('px-2.5 py-1 rounded text-xs font-medium border transition-colors',
              catFilter === cat ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
            )}>
            {cat}
          </button>
        ))}
      </div>

      {/* Summary row */}
      <div className="flex gap-4 text-xs text-gray-500">
        <span>{filtered.length}件表示</span>
        <span>取得総額: <span className="font-semibold text-gray-800">{fmtJPY(filtered.reduce((s, p) => s + p.acquisitionCostJPY, 0))}</span></span>
        <span>評価総額: <span className="font-semibold text-gray-800">{fmtJPY(filtered.reduce((s, p) => s + p.currentValuation, 0))}</span></span>
      </div>

      {/* Property grid */}
      {filtered.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <p className="text-sm text-gray-400">条件に一致する物件がありません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(p => {
            const netYield = getNetYield(p.id, p.acquisitionCostJPY)
            const monthlyIncome = getMonthlyIncome(p.id)
            const activeLeases = getActiveLeases(p.id)
            return (
              <Card key={p.id}
                className="cursor-pointer hover:shadow-md transition-shadow border-gray-200"
                onClick={() => navigate(`/properties/${p.id}`)}>
                <CardContent className="p-0">
                  {/* Card header */}
                  <div className="p-4 border-b border-gray-50">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={10} className="text-gray-400 shrink-0" />
                          <p className="text-[10px] text-gray-500 truncate">{p.prefecture} · {p.address.slice(0, 20)}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge variant={STATUS_BADGE[p.status]} className="text-[9px]">{p.status}</Badge>
                        {p.location === '海外' && (
                          <span className="flex items-center gap-0.5 text-[9px] text-blue-600 font-medium">
                            <Globe size={9} /> {p.country}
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

                  {/* KPIs */}
                  <div className="grid grid-cols-3 divide-x divide-gray-50">
                    <div className="p-3 text-center">
                      <p className="text-[9px] text-gray-400 mb-0.5">取得価格</p>
                      <p className="text-xs font-bold text-gray-800">{(p.acquisitionCostJPY / 1e8).toFixed(1)}億</p>
                    </div>
                    <div className="p-3 text-center">
                      <p className="text-[9px] text-gray-400 mb-0.5">月次収入</p>
                      <p className="text-xs font-bold text-blue-700">{fmtJPY(monthlyIncome)}</p>
                    </div>
                    <div className="p-3 text-center">
                      <p className="text-[9px] text-gray-400 mb-0.5">実質利回り</p>
                      <p className={cn('text-xs font-bold', netYield >= 6 ? 'text-emerald-600' : netYield >= 4 ? 'text-blue-600' : 'text-gray-600')}>
                        {fmtPct(netYield)}
                      </p>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="px-4 pb-3 flex items-center justify-between text-[10px] text-gray-500">
                    <span>管理: {p.managementCompany.slice(0, 12)}</span>
                    <span>契約 {activeLeases}件</span>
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
