import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Clock, CheckCircle2, XCircle, Phone, Mail, Download, Paperclip } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useLeaseStore } from '@/store/leaseStore'
import { usePropertyStore } from '@/store/propertyStore'
import { fmtJPY, fmtDate, daysUntil } from '@/utils/formatters'
import { LeaseStatus } from '@/types'
import { cn } from '@/utils/cn'

const STATUS_CONFIG: Record<LeaseStatus, { label: string; icon: React.ElementType; variant: 'success' | 'warning' | 'destructive' | 'secondary' }> = {
  '契約中':   { label: '契約中',   icon: CheckCircle2, variant: 'success' },
  '退去予定': { label: '退去予定', icon: Clock,        variant: 'warning' },
  '退去済':   { label: '退去済',   icon: XCircle,      variant: 'secondary' },
  '空室':     { label: '空室',     icon: XCircle,      variant: 'destructive' },
}

export default function LeasesPage() {
  const navigate = useNavigate()
  const { leases } = useLeaseStore()
  const { properties } = usePropertyStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<LeaseStatus | 'all'>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  const filtered = useMemo(() => {
    return leases.filter(l => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const p = propertyMap[l.propertyId]
        return (
          l.tenantName.toLowerCase().includes(q) ||
          (p?.name ?? '').toLowerCase().includes(q) ||
          (l.unit ?? '').toLowerCase().includes(q)
        )
      }
      return true
    }).sort((a, b) => a.endDate.localeCompare(b.endDate))
  }, [leases, statusFilter, search, propertyMap])

  function handleExportCSV() {
    const headers = ['契約ID', '物件名', '入居者名', 'テナント種別', '区画', '月額賃料', '共益費・管理費', '敷金', '礼金', '更新料', '保証会社', '契約開始日', '契約終了日', '更新通知日', '契約ステータス', '契約書', '入居者連絡先（電話）', '入居者連絡先（メール）', '備考']
    const rows = leases.map(l => [
      l.id,
      propertyMap[l.propertyId]?.name ?? '',
      l.tenantName,
      l.tenantType,
      l.unit ?? '',
      l.monthlyRent,
      l.commonAreaFee,
      l.securityDeposit,
      l.keyMoney,
      l.renewalFee ?? '',
      l.guarantorCompany ?? '',
      l.startDate,
      l.endDate,
      l.renewalNoticeDate,
      STATUS_CONFIG[l.status].label,
      l.leaseContractFile ?? '',
      l.tenantPhone ?? '',
      l.tenantEmail ?? '',
      l.notes,
    ])
    const csv = [headers, ...rows].map(row => row.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = '賃貸契約一覧.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const counts = useMemo(() => ({
    all:       leases.length,
    active:    leases.filter(l => l.status === '契約中').length,
    expiring:  leases.filter(l => l.status === '退去予定').length,
    taiko:     leases.filter(l => l.status === '退去済').length,
    vacant:    leases.filter(l => l.status === '空室').length,
    totalRent: leases.filter(l => l.status === '契約中' || l.status === '退去予定').reduce((s, l) => s + l.monthlyRent, 0),
  }), [leases])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-800">賃貸契約管理</span>
        <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5 text-xs">
          <Download size={13} /> CSV出力
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">総契約件数</p>
          <p className="text-xl font-bold text-gray-900">{counts.all}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">契約中</p>
          <p className="text-xl font-bold text-emerald-700">{counts.active}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">退去予定（要対応）</p>
          <p className="text-xl font-bold text-amber-600">{counts.expiring}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">契約中 月次賃料計</p>
          <p className="text-lg font-bold text-blue-700">{fmtJPY(counts.totalRent)}</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="入居者名・物件検索..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 w-52 text-xs" />
        </div>
        {(['all', '契約中', '退去予定', '退去済', '空室'] as const).map(s => (
          <button key={s}
            onClick={() => setStatusFilter(s)}
            className={cn('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
              statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            )}>
            {s === 'all'    ? `すべて (${counts.all})`
            : s === '契約中'  ? `契約中 (${counts.active})`
            : s === '退去予定' ? `退去予定 (${counts.expiring})`
            : s === '退去済'  ? `退去済 (${counts.taiko})`
            :                  `空室 (${counts.vacant})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[1000px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名','入居者名','区画','月額賃料','更新料','保証会社','契約期間','残日数','契約ステータス'].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-3 py-8 text-center text-gray-400">条件に一致する契約がありません</td></tr>
              ) : filtered.map((l, i) => {
                const prop = propertyMap[l.propertyId]
                const days = daysUntil(l.endDate)
                const cfg = STATUS_CONFIG[l.status]
                const StatusIcon = cfg.icon
                const isExpanded = expandedId === l.id
                return (
                  <>
                    <tr key={l.id}
                      className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50', 'hover:bg-blue-50 cursor-pointer transition-colors')}
                      onClick={() => setExpandedId(isExpanded ? null : l.id)}>
                      <td className="px-3 py-2">
                        <p className="font-medium text-gray-800 truncate max-w-[130px]">{prop?.name ?? '—'}</p>
                        <p className="text-[10px] text-gray-400">{prop?.prefecture}</p>
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium">{l.tenantName}</p>
                        <p className="text-[10px] text-gray-400">{l.tenantType}</p>
                      </td>
                      <td className="px-3 py-2 text-gray-600">{l.unit ?? '—'}</td>
                      <td className="px-3 py-2 font-semibold text-blue-700">{fmtJPY(l.monthlyRent)}</td>
                      <td className="px-3 py-2 text-gray-600">{l.renewalFee ? fmtJPY(l.renewalFee) : '—'}</td>
                      <td className="px-3 py-2 text-gray-600 max-w-[110px] truncate">{l.guarantorCompany ?? '—'}</td>
                      <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                        {fmtDate(l.startDate)}<br />〜 {fmtDate(l.endDate)}
                      </td>
                      <td className="px-3 py-2">
                        {l.status !== '退去済' && l.status !== '空室' ? (
                          <span className={cn('font-bold',
                            days <= 30 ? 'text-red-600' : days <= 90 ? 'text-amber-600' : 'text-gray-700'
                          )}>
                            {days > 0 ? `${days}日` : '期限切れ'}
                          </span>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant={cfg.variant} className="text-[9px] gap-0.5">
                          <StatusIcon size={9} />
                          {cfg.label}
                        </Badge>
                      </td>
                    </tr>
                    {/* Expanded detail row */}
                    {isExpanded && (
                      <tr key={`${l.id}-exp`} className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50')}>
                        <td colSpan={9} className="px-4 pb-3 pt-0">
                          <div className="bg-blue-50 rounded-lg p-3 space-y-3 text-xs">
                            {/* Financial details */}
                            <div className="flex flex-wrap gap-4">
                              <div>
                                <p className="text-gray-400 mb-0.5">敷金</p>
                                <p className="font-medium">{fmtJPY(l.securityDeposit)}</p>
                              </div>
                              <div>
                                <p className="text-gray-400 mb-0.5">礼金</p>
                                <p className="font-medium">{fmtJPY(l.keyMoney)}</p>
                              </div>
                              <div>
                                <p className="text-gray-400 mb-0.5">共益費・管理費</p>
                                <p className="font-medium">{fmtJPY(l.commonAreaFee)}</p>
                              </div>
                              <div>
                                <p className="text-gray-400 mb-0.5">更新通知日</p>
                                <p className="font-medium">{fmtDate(l.renewalNoticeDate)}</p>
                              </div>
                              <div>
                                <p className="text-gray-400 mb-0.5">契約ID</p>
                                <p className="font-medium text-gray-600">{l.id}</p>
                              </div>
                            </div>
                            {/* 入居者連絡先 */}
                            {(l.tenantPhone || l.tenantEmail) && (
                              <div>
                                <p className="text-gray-400 mb-1">入居者連絡先</p>
                                <div className="flex flex-wrap gap-3">
                                  {l.tenantPhone && (
                                    <div className="flex items-center gap-1">
                                      <Phone size={11} className="text-gray-400" />
                                      <span>{l.tenantPhone}</span>
                                    </div>
                                  )}
                                  {l.tenantEmail && (
                                    <div className="flex items-center gap-1">
                                      <Mail size={11} className="text-gray-400" />
                                      <span>{l.tenantEmail}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            {/* 契約書 */}
                            {l.leaseContractFile && (
                              <div>
                                <p className="text-gray-400 mb-0.5">契約書</p>
                                <div className="flex items-center gap-1">
                                  <Paperclip size={11} className="text-gray-400" />
                                  <span className="font-medium">{l.leaseContractFile}</span>
                                </div>
                              </div>
                            )}
                            {l.notes && (
                              <div>
                                <p className="text-gray-400 mb-0.5">備考</p>
                                <p className="text-gray-700">{l.notes}</p>
                              </div>
                            )}
                            <button
                              onClick={e => { e.stopPropagation(); navigate(`/properties/${l.propertyId}`) }}
                              className="text-blue-600 hover:underline text-[11px]">
                              物件詳細 →
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
