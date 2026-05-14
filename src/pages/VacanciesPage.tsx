import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Home, Download, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useVacancyStore } from '@/store/vacancyStore'
import { usePropertyStore } from '@/store/propertyStore'
import { useLeaseStore } from '@/store/leaseStore'
import { fmtJPY, fmtDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'

export default function VacanciesPage() {
  const navigate = useNavigate()
  const { vacancies } = useVacancyStore()
  const { properties } = usePropertyStore()
  const { leases } = useLeaseStore()

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  // Enrich vacancies with property info and computed days
  const enriched = useMemo(() =>
    vacancies.map(v => {
      const prop = propertyMap[v.propertyId]
      const vacancyDays = Math.floor((Date.now() - new Date(v.vacancyStartDate).getTime()) / 86_400_000)
      const monthlyLoss = v.offeringRent
      const totalLoss = Math.round((vacancyDays / 30) * monthlyLoss)
      return { ...v, prop, vacancyDays, monthlyLoss, totalLoss }
    }).sort((a, b) => b.vacancyDays - a.vacancyDays),
    [vacancies, propertyMap]
  )

  // Portfolio-wide vacancy summary
  const summary = useMemo(() => {
    const totalUnits = properties.reduce((s, p) => s + (p.totalUnits ?? p.ownedUnits ?? 1), 0)
    const activeLeases = leases.filter(l => l.status === '契約中' || l.status === '退去予定').length
    const vacantUnits = vacancies.length
    const occupancyRate = totalUnits > 0 ? ((totalUnits - vacantUnits) / totalUnits) * 100 : 100
    const totalMonthlyLoss = vacancies.reduce((s, v) => s + v.offeringRent, 0)
    const totalLoss = enriched.reduce((s, v) => s + v.totalLoss, 0)
    return { totalUnits, activeLeases, vacantUnits, occupancyRate, totalMonthlyLoss, totalLoss }
  }, [properties, leases, vacancies, enriched])

  function handleExportCSV() {
    const headers = ['物件名', '区画', '空室開始日', '空室日数', '募集賃料', '内見件数', '申込件数', '掲載媒体', '累計損失（概算）', '備考']
    const rows = enriched.map(v => [
      v.prop?.name ?? '',
      v.unit ?? '',
      v.vacancyStartDate,
      v.vacancyDays,
      v.offeringRent,
      v.previewCount,
      v.applicationCount,
      v.recruitingMedia.join('・'),
      v.totalLoss,
      v.notes,
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = '空室管理レポート.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Home size={16} className="text-gray-700" />
          <span className="text-sm font-semibold text-gray-800">空室管理</span>
        </div>
        <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5 text-xs">
          <Download size={13} /> CSV出力
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">稼働率</p>
          <p className={cn('text-xl font-bold', summary.occupancyRate >= 95 ? 'text-emerald-700' : summary.occupancyRate >= 85 ? 'text-amber-600' : 'text-red-600')}>
            {summary.occupancyRate.toFixed(1)}%
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">{summary.totalUnits}室中 {summary.vacantUnits}室空室</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">空室件数</p>
          <p className="text-xl font-bold text-red-600">{summary.vacantUnits}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">月次空室ロス</p>
          <p className="text-lg font-bold text-orange-700">{fmtJPY(summary.totalMonthlyLoss)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">累計損失（概算）</p>
          <p className="text-lg font-bold text-red-700">{fmtJPY(summary.totalLoss)}</p>
        </CardContent></Card>
      </div>

      {/* Vacancy list */}
      {enriched.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <div className="text-center">
            <Home size={24} className="mx-auto mb-2 text-gray-300" />
            <p className="text-sm text-gray-400">空室情報がありません</p>
            <p className="text-xs text-gray-300 mt-1">物件詳細の「空室管理」タブから登録できます</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {enriched.map(v => (
            <Card key={v.id} className={cn(
              'transition-all hover:shadow-md',
              v.vacancyDays > 180 ? 'border-red-200' : v.vacancyDays > 90 ? 'border-amber-200' : 'border-gray-200'
            )}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {/* Vacancy badge */}
                  <div className={cn(
                    'flex flex-col items-center justify-center rounded-lg p-2.5 min-w-[64px] text-center',
                    v.vacancyDays > 180 ? 'bg-red-50' : v.vacancyDays > 90 ? 'bg-amber-50' : 'bg-gray-50'
                  )}>
                    <p className={cn(
                      'text-2xl font-black leading-none',
                      v.vacancyDays > 180 ? 'text-red-600' : v.vacancyDays > 90 ? 'text-amber-600' : 'text-gray-600'
                    )}>{v.vacancyDays}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">日間空室</p>
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {v.prop?.name ?? '—'}{v.unit ? ` / ${v.unit}` : ''}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {v.prop?.category} · {v.prop?.prefecture} · 空室開始: {fmtDate(v.vacancyStartDate)}
                        </p>
                      </div>
                      <Badge
                        variant={v.vacancyDays > 180 ? 'destructive' : v.vacancyDays > 90 ? 'warning' : 'secondary'}
                        className="text-[9px] shrink-0">
                        {v.vacancyDays > 180 ? '長期空室' : v.vacancyDays > 90 ? '要対応' : '募集中'}
                      </Badge>
                    </div>

                    {/* Metrics grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-3 text-xs">
                      <div>
                        <p className="text-gray-400 mb-0.5">募集賃料</p>
                        <p className="font-semibold text-blue-700">{fmtJPY(v.offeringRent)}/月</p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-0.5">内見件数</p>
                        <p className="font-semibold">{v.previewCount}件</p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-0.5">申込件数</p>
                        <p className="font-semibold">{v.applicationCount}件</p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-0.5">掲載媒体</p>
                        <div className="flex flex-wrap gap-1">
                          {v.recruitingMedia.map(m => (
                            <Badge key={m} variant="outline" className="text-[9px]">{m}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-0.5">累計損失（概算）</p>
                        <p className="font-semibold text-red-700">{fmtJPY(v.totalLoss)}</p>
                      </div>
                    </div>

                    {v.notes && (
                      <p className="text-[11px] text-gray-500 mt-2 bg-gray-50 rounded px-2 py-1.5">{v.notes}</p>
                    )}
                  </div>

                  {/* Navigate to property */}
                  <button
                    onClick={() => navigate(`/properties/${v.propertyId}`)}
                    className="shrink-0 p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                    title="物件詳細">
                    <ArrowRight size={15} />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Hint for adding vacancies */}
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
        <Home size={13} className="shrink-0" />
        <span>空室情報の追加・編集は各物件詳細の「空室管理」タブから行えます。</span>
        <button onClick={() => navigate('/properties')} className="ml-auto underline shrink-0">物件一覧へ →</button>
      </div>
    </div>
  )
}
