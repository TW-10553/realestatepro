import { useState, useMemo } from 'react'
import { Download, FileText, TrendingUp, Home, Wrench, Receipt, Calendar, Printer } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { useLeaseStore } from '@/store/leaseStore'
import { useRepairStore } from '@/store/repairStore'
import { useVacancyStore } from '@/store/vacancyStore'
import { calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcMonthlyOpex } from '@/utils/calculators'
import { fmtJPY, fmtPct, fmtDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'

const YEARS = [2025, 2026]

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsPage() {
  const { properties } = usePropertyStore()
  const { financials } = useFinancialStore()
  const { leases } = useLeaseStore()
  const { repairs } = useRepairStore()
  const { vacancies } = useVacancyStore()

  const [selectedYear, setSelectedYear] = useState(2026)
  const [selectedPropId, setSelectedPropId] = useState('all')
  const [activeSection, setActiveSection] = useState<string | null>(null)

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  // ── 1. Annual Income/Expense Report ──────────────────────────────────
  function exportAnnualReport() {
    const headers = [
      '物件名', '年', '賃料収入', '共益費・他収入', '礼金・更新料', '収入合計',
      '管理費', '修繕費', '保険・税金', 'その他経費', '経費合計',
      'NOI', 'ローン返済', 'CF', '実質利回り(%)',
    ]
    const rows = properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id && f.year === selectedYear)
      const income  = pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
      const opex    = pFin.reduce((s, f) => s + calcMonthlyOpex(f), 0)
      const noi     = pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0)
      const cf      = pFin.reduce((s, f) => s + calcMonthlyCF(f), 0)
      const loan    = pFin.reduce((s, f) => s + f.loanRepayment + f.loanInterest, 0)
      const rent    = pFin.reduce((s, f) => s + f.rentalIncome, 0)
      const keyRen  = pFin.reduce((s, f) => s + (f.keyMoneyIncome ?? 0) + (f.renewalFeeIncome ?? 0), 0)
      const other   = pFin.reduce((s, f) => s + f.commonAreaFee + f.parkingIncome + f.otherIncome, 0)
      const mgmt    = pFin.reduce((s, f) => s + f.managementFee, 0)
      const repair  = pFin.reduce((s, f) => s + f.repairFee, 0)
      const taxIns  = pFin.reduce((s, f) => s + f.insuranceFee + f.propertyTax + (f.cityPlanningTax ?? 0), 0)
      const otherE  = opex - mgmt - repair - taxIns
      const netYield = p.acquisitionCostJPY ? ((noi / p.acquisitionCostJPY) * 100).toFixed(2) : '0'
      return [p.name, selectedYear, rent, other, keyRen, income, mgmt, repair, taxIns, otherE, opex, noi, loan, cf, netYield]
    })
    downloadCSV(`年次収支レポート_${selectedYear}.csv`, headers, rows)
  }

  // ── 2. Monthly Detail Report ─────────────────────────────────────────
  function exportMonthlyReport() {
    const target = selectedPropId === 'all'
      ? financials.filter(f => f.year === selectedYear)
      : financials.filter(f => f.propertyId === selectedPropId && f.year === selectedYear)
    const headers = ['物件名', '年', '月', '賃料収入', '共益費', '駐車場', '礼金', '更新料', 'その他収入', '収入合計',
      '管理費', '修繕費', '保険料', '固定資産税', '都市計画税', '管理費(区分)', '水道光熱費', '清掃費', 'その他経費',
      '経費合計', 'NOI', 'ローン元金', 'ローン利息', 'CF']
    const rows = target.map(f => {
      const p = propertyMap[f.propertyId]
      return [
        p?.name ?? f.propertyId, f.year, f.month,
        f.rentalIncome, f.commonAreaFee, f.parkingIncome, f.keyMoneyIncome ?? 0, f.renewalFeeIncome ?? 0, f.otherIncome,
        calcMonthlyTotalIncome(f),
        f.managementFee, f.repairFee, f.insuranceFee, f.propertyTax, f.cityPlanningTax ?? 0,
        f.hoaFee ?? 0, f.waterUtility ?? 0, f.cleaningFee ?? 0, f.otherExpenses,
        calcMonthlyOpex(f), calcMonthlyNOI(f), f.loanRepayment, f.loanInterest, calcMonthlyCF(f),
      ]
    })
    const label = selectedPropId === 'all' ? '全物件' : (propertyMap[selectedPropId]?.name ?? '')
    downloadCSV(`月次収支レポート_${label}_${selectedYear}.csv`, headers, rows)
  }

  // ── 3. Yield Report ──────────────────────────────────────────────────
  function exportYieldReport() {
    const headers = ['物件名', '物件種別', '取得価格', '現在評価額', '含み益', '自己資金',
      '年間収入', '年間NOI', '年間CF', '表面利回り(%)', '実質利回り(%)', 'CCR(%)']
    const rows = properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const annualIncome = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / pFin.length * 12 : 0
      const annualNOI    = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12 : 0
      const annualCF     = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / pFin.length * 12 : 0
      const gross  = p.acquisitionCostJPY ? ((annualIncome / p.acquisitionCostJPY) * 100).toFixed(2) : '0'
      const net    = p.acquisitionCostJPY ? ((annualNOI / p.acquisitionCostJPY) * 100).toFixed(2) : '0'
      const equity = p.ownEquity ?? (p.acquisitionCostJPY - p.loanBalance)
      const ccr    = equity > 0 ? ((annualCF / equity) * 100).toFixed(2) : '0'
      return [
        p.name, p.category, p.acquisitionCostJPY, p.currentValuation,
        p.currentValuation - p.acquisitionCostJPY, equity,
        Math.round(annualIncome), Math.round(annualNOI), Math.round(annualCF),
        gross, net, ccr,
      ]
    })
    downloadCSV('利回りレポート.csv', headers, rows)
  }

  // ── 4. Vacancy Report ────────────────────────────────────────────────
  function exportVacancyReport() {
    const headers = ['物件名', '物件種別', '区画', '空室開始日', '空室日数', '募集賃料', '内見件数', '申込件数', '掲載媒体', '累計損失（概算）', '備考']
    const rows = vacancies.map(v => {
      const p = propertyMap[v.propertyId]
      const days = Math.floor((Date.now() - new Date(v.vacancyStartDate).getTime()) / 86_400_000)
      const loss = Math.round((days / 30) * v.offeringRent)
      return [p?.name ?? '', p?.category ?? '', v.unit ?? '', v.vacancyStartDate, days, v.offeringRent, v.previewCount, v.applicationCount, v.recruitingMedia.join('・'), loss, v.notes]
    })
    downloadCSV('空室レポート.csv', headers, rows)
  }

  // ── 5. Repair Cost Report ────────────────────────────────────────────
  function exportRepairReport() {
    const headers = ['物件名', '報告日', '完了日', 'カテゴリ', '内容', '業者', '見積金額', '実績金額', 'ステータス', '保証期限', '備考']
    const rows = repairs.map(r => {
      const p = propertyMap[r.propertyId]
      return [
        p?.name ?? '', r.reportedDate, r.completedDate ?? '', r.category, r.description, r.contractor,
        r.costEstimate, r.costActual ?? '', r.status, r.warrantyExpiry ?? '', r.notes,
      ]
    })
    downloadCSV('修繕費レポート.csv', headers, rows)
  }

  // ── 6. Lease Contract List ───────────────────────────────────────────
  function exportLeaseReport() {
    const headers = ['物件名', 'テナント名', 'テナント種別', '区画', '面積(㎡)', '契約開始日', '契約終了日',
      '更新通知日', '月額賃料', '共益費', '敷金', '礼金', '更新料', '保証会社', '電話', 'メール', 'ステータス', '備考']
    const rows = leases.map(l => {
      const p = propertyMap[l.propertyId]
      return [
        p?.name ?? '', l.tenantName, l.tenantType, l.unit ?? '', l.floorArea,
        l.startDate, l.endDate, l.renewalNoticeDate,
        l.monthlyRent, l.commonAreaFee, l.securityDeposit, l.keyMoney, l.renewalFee ?? '',
        l.guarantorCompany ?? '', l.tenantPhone ?? '', l.tenantEmail ?? '',
        l.status, l.notes,
      ]
    })
    downloadCSV('賃貸契約一覧.csv', headers, rows)
  }

  // ── 7. Payment Schedule ──────────────────────────────────────────────
  const paymentSchedule = useMemo(() => {
    const now = new Date()
    const items: { property: string; type: string; amount: number; dueDate: string; notes: string }[] = []
    properties.forEach(p => {
      // Monthly loan
      if (p.loanBalance > 0) {
        const pFin = financials.filter(f => f.propertyId === p.id)
        const latest = pFin[pFin.length - 1]
        if (latest) {
          items.push({
            property: p.name, type: 'ローン返済', amount: latest.loanRepayment + latest.loanInterest,
            dueDate: `毎月末日`, notes: `元金 ${fmtJPY(latest.loanRepayment)} + 利息 ${fmtJPY(latest.loanInterest)}`,
          })
        }
      }
      // Property tax (paid in May, June, August in Japan)
      const nextTax = now.getMonth() < 4 ? new Date(now.getFullYear(), 4, 31) : new Date(now.getFullYear() + 1, 4, 31)
      const pFin = financials.filter(f => f.propertyId === p.id)
      const taxMonth = pFin.find(f => f.month === 5)
      if (taxMonth && taxMonth.propertyTax > 0) {
        items.push({
          property: p.name, type: '固定資産税（第1期）',
          amount: taxMonth.propertyTax, dueDate: `${nextTax.getFullYear()}/05/31`,
          notes: '年4回分割払い',
        })
      }
      // Insurance
      const insuranceFin = pFin.find(f => f.insuranceFee > 0)
      if (insuranceFin) {
        items.push({
          property: p.name, type: '火災保険料',
          amount: insuranceFin.insuranceFee, dueDate: `年次更新`,
          notes: '更新日は保険証券を確認',
        })
      }
    })
    return items
  }, [properties, financials])

  function exportPaymentSchedule() {
    const headers = ['物件名', '種別', '金額', '支払期限', '備考']
    const rows = paymentSchedule.map(i => [i.property, i.type, i.amount, i.dueDate, i.notes])
    downloadCSV('支払予定一覧.csv', headers, rows)
  }

  // Preview table helper
  const previewRows = useMemo(() => {
    return properties.slice(0, 3).map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id && f.year === selectedYear)
      const noi   = pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0)
      const cf    = pFin.reduce((s, f) => s + calcMonthlyCF(f), 0)
      const income = pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
      const netYield = p.acquisitionCostJPY ? (noi / p.acquisitionCostJPY) * 100 : 0
      return { name: p.name.slice(0, 12), income, noi, cf, netYield }
    })
  }, [properties, financials, selectedYear])

  const REPORT_CARDS = [
    {
      id: 'annual',
      icon: TrendingUp,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      title: '年次収支レポート',
      desc: '物件別の年間収入・経費・NOI・CF・利回りを一覧出力',
      action: exportAnnualReport,
    },
    {
      id: 'monthly',
      icon: Calendar,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      title: '月次収支レポート',
      desc: '月別の全収支明細（全項目）を出力。物件・年度で絞り込み可',
      action: exportMonthlyReport,
    },
    {
      id: 'yield',
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      title: '利回りレポート',
      desc: '全物件の表面利回り・実質利回り・CCR・含み益を出力',
      action: exportYieldReport,
    },
    {
      id: 'vacancy',
      icon: Home,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      title: '空室レポート',
      desc: '現在の空室状況・空室日数・損失額・募集状況を出力',
      action: exportVacancyReport,
    },
    {
      id: 'repair',
      icon: Wrench,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      title: '修繕費レポート',
      desc: '全修繕履歴（見積・実績・業者・保証期限）を出力',
      action: exportRepairReport,
    },
    {
      id: 'lease',
      icon: FileText,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
      title: '賃貸契約一覧',
      desc: '全契約情報（テナント・賃料・敷礼・保証会社・連絡先）を出力',
      action: exportLeaseReport,
    },
    {
      id: 'payment',
      icon: Receipt,
      color: 'text-red-600',
      bg: 'bg-red-50',
      title: '支払予定一覧',
      desc: 'ローン・固定資産税・保険料等の定期支払スケジュールを出力',
      action: exportPaymentSchedule,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header + filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText size={16} className="text-gray-700" />
          <span className="text-sm font-semibold text-gray-800">レポート出力</span>
        </div>
        <div className="flex gap-2">
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {YEARS.map(y => <SelectItem key={y} value={String(y)} className="text-xs">{y}年度</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedPropId} onValueChange={setSelectedPropId}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">全物件</SelectItem>
              {properties.map(p => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Report cards grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_CARDS.map(r => {
          const Icon = r.icon
          return (
            <Card key={r.id} className="hover:shadow-md transition-all cursor-pointer"
              onClick={() => setActiveSection(activeSection === r.id ? null : r.id)}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg shrink-0', r.bg)}>
                    <Icon size={17} className={r.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800">{r.title}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5 leading-relaxed">{r.desc}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={e => { e.stopPropagation(); r.action() }}
                    className="gap-1.5 text-xs h-7">
                    <Download size={12} /> CSV出力
                  </Button>
                  <Button size="sm" variant="outline"
                    onClick={e => { e.stopPropagation(); window.print() }}
                    className="gap-1.5 text-xs h-7">
                    <Printer size={12} /> 印刷
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Annual preview table */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">年次収支サマリー（{selectedYear}年 プレビュー）</CardTitle>
            <Button size="sm" variant="outline" onClick={exportAnnualReport} className="gap-1.5 text-xs h-7">
              <Download size={12} /> 全物件CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[700px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名', '年間収入', '年間NOI', '年間CF', '実質利回り', '判定'].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {properties.map((p, i) => {
                const pFin = financials.filter(f => f.propertyId === p.id && f.year === selectedYear)
                const income = pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
                const noi    = pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0)
                const cf     = pFin.reduce((s, f) => s + calcMonthlyCF(f), 0)
                const ny     = p.acquisitionCostJPY ? (noi / p.acquisitionCostJPY) * 100 : 0
                return (
                  <tr key={p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 font-medium truncate max-w-[160px]">{p.name}</td>
                    <td className="px-3 py-2 text-blue-700 font-medium">{fmtJPY(income)}</td>
                    <td className="px-3 py-2 text-emerald-700 font-medium">{fmtJPY(noi)}</td>
                    <td className={cn('px-3 py-2 font-bold', cf >= 0 ? 'text-violet-700' : 'text-red-600')}>{fmtJPY(cf)}</td>
                    <td className="px-3 py-2">{fmtPct(ny)}</td>
                    <td className="px-3 py-2">
                      <Badge variant={ny >= 6 ? 'success' : ny >= 4 ? 'secondary' : 'warning'} className="text-[9px]">
                        {ny >= 6 ? '良好' : ny >= 4 ? '標準' : '要改善'}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Payment schedule preview */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">支払予定一覧（定期支払）</CardTitle>
            <Button size="sm" variant="outline" onClick={exportPaymentSchedule} className="gap-1.5 text-xs h-7">
              <Download size={12} /> CSV出力
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名', '種別', '金額', '支払期限', '備考'].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paymentSchedule.map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-2 font-medium truncate max-w-[150px]">{item.property}</td>
                  <td className="px-3 py-2">
                    <Badge variant={item.type.includes('ローン') ? 'secondary' : item.type.includes('税') ? 'warning' : 'outline'} className="text-[9px]">
                      {item.type}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 font-medium text-gray-800">{fmtJPY(item.amount)}</td>
                  <td className="px-3 py-2 text-gray-600">{item.dueDate}</td>
                  <td className="px-3 py-2 text-gray-400">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
