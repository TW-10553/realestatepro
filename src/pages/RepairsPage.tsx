import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Wrench, Download } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useRepairStore } from '@/store/repairStore'
import { usePropertyStore } from '@/store/propertyStore'
import { fmtJPY, fmtDate } from '@/utils/formatters'
import { RepairStatus, RepairCategory } from '@/types'
import { cn } from '@/utils/cn'

const STATUS_CONFIG: Record<RepairStatus, { label: string; variant: 'success' | 'warning' | 'secondary' | 'destructive' }> = {
  completed:   { label: '完了',   variant: 'success' },
  in_progress: { label: '進行中', variant: 'warning' },
  planned:     { label: '予定',   variant: 'secondary' },
  cancelled:   { label: 'キャンセル', variant: 'destructive' },
}

const CATEGORIES: (RepairCategory | 'all')[] = ['all', '設備修繕', '外壁・屋根', '内装', '設備交換', '清掃', '緊急修繕', 'その他']

export default function RepairsPage() {
  const navigate = useNavigate()
  const { repairs } = useRepairStore()
  const { properties } = usePropertyStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<RepairStatus | 'all'>('all')
  const [catFilter, setCatFilter] = useState<RepairCategory | 'all'>('all')

  function handleExportCSV() {
    const headers = ['物件名', '報告日', 'カテゴリ', '内容', '業者', '見積金額', '実績金額', '完了日', '状態', '備考']
    const rows = repairs.map(r => [
      propertyMap[r.propertyId]?.name ?? '',
      r.reportedDate,
      r.category,
      r.description,
      r.contractor,
      r.costEstimate,
      r.costActual ?? '',
      r.completedDate ?? '',
      STATUS_CONFIG[r.status].label,
      r.notes,
    ])
    const csv = [headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = '修繕履歴レポート.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  const filtered = useMemo(() => {
    return repairs.filter(r => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (catFilter !== 'all' && r.category !== catFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const p = propertyMap[r.propertyId]
        return (
          r.description.toLowerCase().includes(q) ||
          r.contractor.toLowerCase().includes(q) ||
          (p?.name ?? '').toLowerCase().includes(q)
        )
      }
      return true
    }).sort((a, b) => b.reportedDate.localeCompare(a.reportedDate))
  }, [repairs, statusFilter, catFilter, search, propertyMap])

  const totalActual = repairs.filter(r => r.status === 'completed').reduce((s, r) => s + (r.costActual ?? 0), 0)
  const totalPlanned = repairs.filter(r => r.status !== 'cancelled').reduce((s, r) => s + r.costEstimate, 0)
  const activeCount = repairs.filter(r => r.status === 'in_progress' || r.status === 'planned').length

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wrench size={16} className="text-gray-700" />
          <span className="text-sm font-semibold text-gray-800">修繕履歴</span>
        </div>
        <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5 text-xs">
          <Download size={13} /> CSV出力
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">対応中・予定件数</p>
          <p className="text-xl font-bold text-amber-600">{activeCount}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">年間修繕費（実績）</p>
          <p className="text-lg font-bold text-gray-800">{fmtJPY(totalActual)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">修繕費合計（見積含む）</p>
          <p className="text-lg font-bold text-gray-800">{fmtJPY(totalPlanned)}</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="内容・業者・物件検索..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 w-52 text-xs" />
        </div>
        {(['all', 'planned', 'in_progress', 'completed'] as const).map(s => (
          <button key={s}
            onClick={() => setStatusFilter(s)}
            className={cn('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
              statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            )}>
            {s === 'all' ? 'すべて' : STATUS_CONFIG[s as RepairStatus].label}
          </button>
        ))}
      </div>

      {/* Category chips */}
      <div className="flex gap-1.5 flex-wrap">
        {CATEGORIES.map(c => (
          <button key={c}
            onClick={() => setCatFilter(c)}
            className={cn('px-2 py-0.5 rounded text-[11px] font-medium border transition-colors',
              catFilter === c ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
            )}>
            {c === 'all' ? '全カテゴリ' : c}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[800px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名','報告日','カテゴリ','内容','業者','見積金額','実績金額','完了日','状態'].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-3 py-8 text-center text-gray-400">条件に一致する修繕履歴がありません</td></tr>
              ) : filtered.map((r, i) => {
                const prop = propertyMap[r.propertyId]
                const cfg = STATUS_CONFIG[r.status]
                return (
                  <tr key={r.id}
                    className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50', 'hover:bg-blue-50 cursor-pointer')}
                    onClick={() => navigate(`/properties/${r.propertyId}`)}>
                    <td className="px-3 py-2">
                      <p className="font-medium truncate max-w-[120px]">{prop?.name ?? '—'}</p>
                    </td>
                    <td className="px-3 py-2 text-gray-600 whitespace-nowrap">{fmtDate(r.reportedDate)}</td>
                    <td className="px-3 py-2">
                      <Badge variant="secondary" className="text-[9px]">{r.category}</Badge>
                    </td>
                    <td className="px-3 py-2 font-medium max-w-[180px]">
                      <p className="truncate">{r.description}</p>
                      {r.notes && <p className="text-[10px] text-gray-400 truncate">{r.notes}</p>}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{r.contractor}</td>
                    <td className="px-3 py-2 text-gray-700">{fmtJPY(r.costEstimate)}</td>
                    <td className="px-3 py-2 font-medium text-gray-800">{r.costActual ? fmtJPY(r.costActual) : '—'}</td>
                    <td className="px-3 py-2 text-gray-600">{r.completedDate ? fmtDate(r.completedDate) : '—'}</td>
                    <td className="px-3 py-2">
                      <Badge variant={cfg.variant} className="text-[9px]">{cfg.label}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
