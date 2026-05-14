import { useState, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Download, Pencil } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcMonthlyOpex } from '@/utils/calculators'
import { fmtJPY, fmtPct } from '@/utils/formatters'
import { MonthlyFinancial } from '@/types'
import { cn } from '@/utils/cn'

const YEARS = [2025, 2026]

function aggField(arr: MonthlyFinancial[], key: keyof MonthlyFinancial): number {
  return arr.reduce((s, f) => s + ((f[key] as number) ?? 0), 0)
}

export default function RevenuePage() {
  const { propertyId } = useParams<{ propertyId?: string }>()
  const { properties } = usePropertyStore()
  const { financials, getByPropertyYear, updateFinancial } = useFinancialStore()

  const [selectedPropId, setSelectedPropId] = useState<string>(propertyId ?? 'all')
  const [selectedYear, setSelectedYear] = useState<number>(2026)
  const [editing, setEditing] = useState<MonthlyFinancial | null>(null)
  const [editForm, setEditForm] = useState<MonthlyFinancial | null>(null)

  const selectedProp = properties.find(p => p.id === selectedPropId)

  function openEdit(f: MonthlyFinancial) {
    if (selectedPropId === 'all') return
    setEditing(f)
    setEditForm({ ...f })
  }

  function handleEditSave() {
    if (!editing || !editForm) return
    updateFinancial(editing.id, editForm)
    setEditing(null)
    setEditForm(null)
  }

  function updateField(key: keyof MonthlyFinancial, value: number) {
    if (!editForm) return
    setEditForm({ ...editForm, [key]: value })
  }

  const viewFinancials = useMemo(() => {
    if (selectedPropId === 'all') {
      const months = Array.from({ length: 12 }, (_, i) => i + 1)
      return months.map(month => {
        const mFin = financials.filter(f => f.year === selectedYear && f.month === month)
        if (mFin.length === 0) return null
        return {
          id: `agg-${selectedYear}-${month}`,
          propertyId: 'all',
          year: selectedYear,
          month,
          rentalIncome:      aggField(mFin, 'rentalIncome'),
          commonAreaFee:     aggField(mFin, 'commonAreaFee'),
          parkingIncome:     aggField(mFin, 'parkingIncome'),
          keyMoneyIncome:    aggField(mFin, 'keyMoneyIncome'),
          renewalFeeIncome:  aggField(mFin, 'renewalFeeIncome'),
          otherIncome:       aggField(mFin, 'otherIncome'),
          managementFee:     aggField(mFin, 'managementFee'),
          repairFee:         aggField(mFin, 'repairFee'),
          insuranceFee:      aggField(mFin, 'insuranceFee'),
          propertyTax:       aggField(mFin, 'propertyTax'),
          cityPlanningTax:   aggField(mFin, 'cityPlanningTax'),
          hoaFee:            aggField(mFin, 'hoaFee'),
          waterUtility:      aggField(mFin, 'waterUtility'),
          cleaningFee:       aggField(mFin, 'cleaningFee'),
          otherExpenses:     aggField(mFin, 'otherExpenses'),
          loanRepayment:     aggField(mFin, 'loanRepayment'),
          loanInterest:      aggField(mFin, 'loanInterest'),
          depreciationMonthly: aggField(mFin, 'depreciationMonthly'),
        } as MonthlyFinancial
      }).filter(Boolean) as MonthlyFinancial[]
    }
    return getByPropertyYear(selectedPropId, selectedYear)
  }, [selectedPropId, selectedYear, financials])

  const chartData = useMemo(() =>
    viewFinancials.map(f => ({
      label: `${f.month}月`,
      収入: Math.round(calcMonthlyTotalIncome(f) / 10_000),
      経費: Math.round(calcMonthlyOpex(f) / 10_000),
      NOI: Math.round(calcMonthlyNOI(f) / 10_000),
      CF: Math.round(calcMonthlyCF(f) / 10_000),
    })),
    [viewFinancials]
  )

  const annual = useMemo(() => ({
    income:          viewFinancials.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0),
    opex:            viewFinancials.reduce((s, f) => s + calcMonthlyOpex(f), 0),
    noi:             viewFinancials.reduce((s, f) => s + calcMonthlyNOI(f), 0),
    cf:              viewFinancials.reduce((s, f) => s + calcMonthlyCF(f), 0),
    rent:            viewFinancials.reduce((s, f) => s + f.rentalIncome, 0),
    commonArea:      viewFinancials.reduce((s, f) => s + f.commonAreaFee, 0),
    parking:         viewFinancials.reduce((s, f) => s + f.parkingIncome, 0),
    keyMoney:        viewFinancials.reduce((s, f) => s + (f.keyMoneyIncome ?? 0), 0),
    renewalIncome:   viewFinancials.reduce((s, f) => s + (f.renewalFeeIncome ?? 0), 0),
    other:           viewFinancials.reduce((s, f) => s + f.otherIncome, 0),
    mgmt:            viewFinancials.reduce((s, f) => s + f.managementFee, 0),
    repair:          viewFinancials.reduce((s, f) => s + f.repairFee, 0),
    tax:             viewFinancials.reduce((s, f) => s + f.propertyTax + (f.cityPlanningTax ?? 0), 0),
    hoa:             viewFinancials.reduce((s, f) => s + (f.hoaFee ?? 0), 0),
    water:           viewFinancials.reduce((s, f) => s + (f.waterUtility ?? 0), 0),
    cleaning:        viewFinancials.reduce((s, f) => s + (f.cleaningFee ?? 0), 0),
    loan:            viewFinancials.reduce((s, f) => s + f.loanRepayment + f.loanInterest, 0),
    depr:            viewFinancials.reduce((s, f) => s + f.depreciationMonthly, 0),
  }), [viewFinancials])

  const grossYield = selectedProp ? (annual.rent / selectedProp.acquisitionCostJPY) * 100 : 0
  const netYield = selectedProp ? (annual.noi / selectedProp.acquisitionCostJPY) * 100 : 0

  function handleExportCSV() {
    const headers = [
      '年月',
      '賃料収入','共益費収入','礼金','更新料','駐車場収入','その他収入','収入合計',
      '管理費','修繕費','固定資産税','都市計画税','保険料','共用部費用','水道光熱費','清掃費','その他費用','経費合計',
      'NOI','ローン返済（元金）','ローン返済（利息）','減価償却','CF',
    ]
    const rows = viewFinancials.map(f => [
      `${f.year}/${f.month}`,
      f.rentalIncome, f.commonAreaFee, f.keyMoneyIncome ?? 0, f.renewalFeeIncome ?? 0, f.parkingIncome, f.otherIncome, calcMonthlyTotalIncome(f),
      f.managementFee, f.repairFee, f.propertyTax, f.cityPlanningTax ?? 0, f.insuranceFee, f.hoaFee ?? 0, f.waterUtility ?? 0, f.cleaningFee ?? 0, f.otherExpenses, calcMonthlyOpex(f),
      calcMonthlyNOI(f), f.loanRepayment, f.loanInterest, f.depreciationMonthly, calcMonthlyCF(f),
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `収益データ_${selectedPropId === 'all' ? '全物件' : selectedProp?.name ?? ''}_${selectedYear}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center">
          <Select value={selectedPropId} onValueChange={setSelectedPropId}>
            <SelectTrigger className="w-52 h-8 text-xs"><SelectValue placeholder="物件を選択" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">全物件（ポートフォリオ合計）</SelectItem>
              {properties.map(p => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {YEARS.map(y => <SelectItem key={y} value={String(y)} className="text-xs">{y}年度</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5">
          <Download size={13} /> CSV出力
        </Button>
      </div>

      {/* 自動集計 KPI (Auto-aggregated KPIs) */}
      <div>
        <p className="text-[11px] font-semibold text-gray-600 mb-2">月間収支（自動集計）</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: '月間総収入',
              value: fmtJPY(viewFinancials.length ? annual.income / viewFinancials.length : 0),
              sub: `直近月 ${fmtJPY(viewFinancials.length ? calcMonthlyTotalIncome(viewFinancials[viewFinancials.length - 1]) : 0)}`,
              color: 'text-blue-700',
            },
            {
              label: '月間総支出',
              value: fmtJPY(viewFinancials.length ? annual.opex / viewFinancials.length : 0),
              sub: `直近月 ${fmtJPY(viewFinancials.length ? calcMonthlyOpex(viewFinancials[viewFinancials.length - 1]) : 0)}`,
              color: 'text-red-700',
            },
            {
              label: 'NOI（月平均）',
              value: fmtJPY(viewFinancials.length ? annual.noi / viewFinancials.length : 0),
              sub: `年間 ${fmtJPY(annual.noi)}`,
              color: 'text-emerald-700',
            },
            {
              label: '年間収支見込み',
              value: fmtJPY(annual.cf),
              sub: `収入 − 支出 − ローン返済`,
              color: 'text-violet-700',
            },
          ].map(k => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <p className="text-[10px] text-gray-400 mb-1">{k.label}</p>
                <p className={cn('text-sm font-bold', k.color)}>{k.value}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">{k.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 年間サマリー */}
      <div>
        <p className="text-[11px] font-semibold text-gray-600 mb-2">年間サマリー（自動集計）</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: '年間総収入', value: fmtJPY(annual.income), color: 'text-blue-700' },
            { label: '年間総支出', value: fmtJPY(annual.opex),   color: 'text-red-700' },
            { label: '年間NOI',    value: fmtJPY(annual.noi),    color: 'text-emerald-700' },
            { label: selectedProp ? '実質利回り' : 'CF（年間）',
              value: selectedProp ? fmtPct(netYield) : fmtJPY(annual.cf),
              color: selectedProp ? 'text-orange-700' : 'text-violet-700',
              sub: selectedProp ? `表面 ${fmtPct(grossYield)}` : undefined,
            },
          ].map(k => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <p className="text-[10px] text-gray-400 mb-1">{k.label}</p>
                <p className={cn('text-sm font-bold', k.color)}>{k.value}</p>
                {k.sub && <p className="text-[10px] text-gray-400 mt-0.5">{k.sub}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">月次収支推移（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="収入" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="NOI" stroke="#22c55e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="CF" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">収入・経費内訳（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="収入" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="経費" fill="#f97316" radius={[2, 2, 0, 0]} />
                <Bar dataKey="NOI" fill="#22c55e" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Monthly detail table */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm">月次収支詳細（{selectedYear}年）</CardTitle>
          {selectedPropId !== 'all' && (
            <span className="text-[10px] text-gray-400">行末の編集ボタンで各月の値を編集できます</span>
          )}
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[2000px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-3 py-1 text-left sticky left-0 bg-slate-800" rowSpan={2}>年月</th>
                <th colSpan={6} className="px-3 py-1 text-center text-blue-300 border-b border-slate-600 font-semibold">収入</th>
                <th className="px-3 py-1 text-center text-blue-300 font-bold border-b border-slate-600" rowSpan={2}>収入<br/>合計</th>
                <th colSpan={9} className="px-3 py-1 text-center text-red-300 border-b border-slate-600 font-semibold">経費</th>
                <th className="px-3 py-1 text-center text-red-300 font-bold border-b border-slate-600" rowSpan={2}>経費<br/>合計</th>
                <th className="px-3 py-1 text-center text-emerald-300 font-bold border-b border-slate-600" rowSpan={2}>NOI</th>
                <th className="px-3 py-1 text-center border-b border-slate-600" rowSpan={2}>ローン<br/>返済</th>
                <th className="px-3 py-1 text-center text-violet-300 font-bold border-b border-slate-600" rowSpan={2}>CF</th>
                {selectedPropId !== 'all' && (
                  <th className="px-2 py-1 text-center border-b border-slate-600" rowSpan={2}>編集</th>
                )}
              </tr>
              <tr>
                <th className="px-3 py-1 text-right whitespace-nowrap">賃料収入</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">共益費収入</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">礼金</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">更新料</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">駐車場収入</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">その他収入</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">管理費</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">修繕費</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">固定資産税</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">都市計画税</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">保険料</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">共用部費用</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">水道光熱費</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">清掃費</th>
                <th className="px-3 py-1 text-right whitespace-nowrap">その他費用</th>
              </tr>
            </thead>
            <tbody>
              {viewFinancials.map((f, i) => {
                const income  = calcMonthlyTotalIncome(f)
                const opex    = calcMonthlyOpex(f)
                const noi     = calcMonthlyNOI(f)
                const cf      = calcMonthlyCF(f)
                return (
                  <tr key={f.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-1.5 font-medium sticky left-0 bg-inherit whitespace-nowrap">{f.year}/{f.month}月</td>
                    <td className="px-3 py-1.5 text-right">{fmtJPY(f.rentalIncome)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.commonAreaFee > 0 ? fmtJPY(f.commonAreaFee) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-amber-700">{(f.keyMoneyIncome ?? 0) > 0 ? fmtJPY(f.keyMoneyIncome!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-amber-700">{(f.renewalFeeIncome ?? 0) > 0 ? fmtJPY(f.renewalFeeIncome!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.parkingIncome > 0 ? fmtJPY(f.parkingIncome) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.otherIncome > 0 ? fmtJPY(f.otherIncome) : '—'}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-blue-700">{fmtJPY(income)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.managementFee)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.repairFee)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.propertyTax > 0 ? fmtJPY(f.propertyTax) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{(f.cityPlanningTax ?? 0) > 0 ? fmtJPY(f.cityPlanningTax!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.insuranceFee > 0 ? fmtJPY(f.insuranceFee) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{(f.hoaFee ?? 0) > 0 ? fmtJPY(f.hoaFee!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{(f.waterUtility ?? 0) > 0 ? fmtJPY(f.waterUtility!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{(f.cleaningFee ?? 0) > 0 ? fmtJPY(f.cleaningFee!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{f.otherExpenses > 0 ? fmtJPY(f.otherExpenses) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-red-700">{fmtJPY(opex)}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-emerald-700">{fmtJPY(noi)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.loanRepayment + f.loanInterest)}</td>
                    <td className="px-3 py-1.5 text-right font-bold text-violet-700">{fmtJPY(cf)}</td>
                    {selectedPropId !== 'all' && (
                      <td className="px-2 py-1.5 text-center">
                        <button
                          onClick={() => openEdit(f)}
                          className="p-1 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                          title="この月の項目を編集">
                          <Pencil size={12} />
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
              {/* Totals row */}
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
                <td className="px-3 py-2 sticky left-0 bg-slate-100">合計</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.rent)}</td>
                <td className="px-3 py-2 text-right text-gray-600">{annual.commonArea > 0 ? fmtJPY(annual.commonArea) : '—'}</td>
                <td className="px-3 py-2 text-right text-amber-700">{annual.keyMoney > 0 ? fmtJPY(annual.keyMoney) : '—'}</td>
                <td className="px-3 py-2 text-right text-amber-700">{annual.renewalIncome > 0 ? fmtJPY(annual.renewalIncome) : '—'}</td>
                <td className="px-3 py-2 text-right text-gray-600">{annual.parking > 0 ? fmtJPY(annual.parking) : '—'}</td>
                <td className="px-3 py-2 text-right text-gray-600">{annual.other > 0 ? fmtJPY(annual.other) : '—'}</td>
                <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(annual.income)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.mgmt)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.repair)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(viewFinancials.reduce((s, f) => s + f.propertyTax, 0))}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(viewFinancials.reduce((s, f) => s + (f.cityPlanningTax ?? 0), 0))}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(viewFinancials.reduce((s, f) => s + f.insuranceFee, 0))}</td>
                <td className="px-3 py-2 text-right">{annual.hoa > 0 ? fmtJPY(annual.hoa) : '—'}</td>
                <td className="px-3 py-2 text-right">{annual.water > 0 ? fmtJPY(annual.water) : '—'}</td>
                <td className="px-3 py-2 text-right">{annual.cleaning > 0 ? fmtJPY(annual.cleaning) : '—'}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(viewFinancials.reduce((s, f) => s + f.otherExpenses, 0))}</td>
                <td className="px-3 py-2 text-right text-red-700">{fmtJPY(annual.opex)}</td>
                <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(annual.noi)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.loan)}</td>
                <td className="px-3 py-2 text-right text-violet-700">{fmtJPY(annual.cf)}</td>
                {selectedPropId !== 'all' && <td />}
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Annual expense breakdown */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">年間収支内訳サマリー（{selectedYear}年）</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="font-semibold text-blue-700 mb-1.5">収入内訳</p>
              {[
                ['賃料収入',   annual.rent],
                ['共益費収入', annual.commonArea],
                ['礼金',       annual.keyMoney],
                ['更新料',     annual.renewalIncome],
                ['駐車場収入', annual.parking],
                ['その他収入', annual.other],
              ].map(([l, v]) => (v as number) > 0 && (
                <div key={l as string} className="flex justify-between py-0.5 border-b border-gray-50">
                  <span className="text-gray-500">{l}</span>
                  <span className="font-medium">{fmtJPY(v as number)}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="font-semibold text-red-700 mb-1.5">経費内訳（運営）</p>
              {[
                ['管理費',     annual.mgmt],
                ['修繕費',     annual.repair],
                ['固定資産税', viewFinancials.reduce((s, f) => s + f.propertyTax, 0)],
                ['都市計画税', viewFinancials.reduce((s, f) => s + (f.cityPlanningTax ?? 0), 0)],
                ['保険料',     viewFinancials.reduce((s, f) => s + f.insuranceFee, 0)],
              ].map(([l, v]) => (v as number) > 0 && (
                <div key={l as string} className="flex justify-between py-0.5 border-b border-gray-50">
                  <span className="text-gray-500">{l}</span>
                  <span className="font-medium">{fmtJPY(v as number)}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="font-semibold text-red-700 mb-1.5">経費内訳（その他）</p>
              {[
                ['共用部費用', annual.hoa],
                ['水道光熱費', annual.water],
                ['清掃費',     annual.cleaning],
                ['その他費用', viewFinancials.reduce((s, f) => s + f.otherExpenses, 0)],
              ].map(([l, v]) => (v as number) > 0 && (
                <div key={l as string} className="flex justify-between py-0.5 border-b border-gray-50">
                  <span className="text-gray-500">{l}</span>
                  <span className="font-medium">{fmtJPY(v as number)}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="font-semibold text-gray-700 mb-1.5">財務・その他</p>
              {[
                ['ローン返済', annual.loan],
                ['年間減価償却', annual.depr],
              ].map(([l, v]) => (
                <div key={l as string} className="flex justify-between py-0.5 border-b border-gray-50">
                  <span className="text-gray-500">{l}</span>
                  <span className="font-medium">{fmtJPY(v as number)}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editing !== null} onOpenChange={open => { if (!open) { setEditing(null); setEditForm(null) } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm">
              {editing && `${editing.year}年${editing.month}月の項目を編集`}
              {selectedProp && <span className="text-xs text-gray-500 ml-2">— {selectedProp.name}</span>}
            </DialogTitle>
          </DialogHeader>
          {editForm && (
            <div className="space-y-4 pt-2 text-xs">
              {/* 収入 */}
              <div>
                <p className="text-xs font-semibold text-blue-700 mb-2">収入項目</p>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['rentalIncome',     '賃料収入',   '月額賃料'],
                    ['commonAreaFee',    '共益費収入', '入居者負担分'],
                    ['keyMoneyIncome',   '礼金',       '契約時収入'],
                    ['renewalFeeIncome', '更新料',     '更新時収入'],
                    ['parkingIncome',    '駐車場収入', '該当する場合'],
                    ['otherIncome',      'その他収入', '光熱費精算等'],
                  ] as const).map(([key, label, hint]) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-xs flex items-baseline gap-1">
                        <span>{label}</span>
                        <span className="text-[9px] text-gray-400">{hint}</span>
                      </Label>
                      <Input
                        type="number"
                        value={(editForm[key] as number | undefined) ?? 0}
                        onChange={e => updateField(key as keyof MonthlyFinancial, Number(e.target.value))}
                        className="h-8 text-xs" />
                    </div>
                  ))}
                </div>
              </div>

              {/* 経費 */}
              <div>
                <p className="text-xs font-semibold text-red-700 mb-2">経費項目</p>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['managementFee',   '管理費',     '建物管理費・PM fee'],
                    ['repairFee',       '修繕費',     '原状回復・設備修理等'],
                    ['propertyTax',     '固定資産税', '年間または月割管理'],
                    ['cityPlanningTax', '都市計画税', '該当する場合'],
                    ['insuranceFee',    '保険料',     '火災保険・賠償責任保険等'],
                    ['hoaFee',          '共用部費用', 'Common Charge、HOA費用等'],
                    ['waterUtility',    '水道光熱費', 'オーナー負担分'],
                    ['cleaningFee',     '清掃費',     '短期賃貸・ホテル型物件等'],
                    ['otherExpenses',   'その他費用', '弁護士・会計・広告費等'],
                  ] as const).map(([key, label, hint]) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-xs flex items-baseline gap-1">
                        <span>{label}</span>
                        <span className="text-[9px] text-gray-400">{hint}</span>
                      </Label>
                      <Input
                        type="number"
                        value={(editForm[key] as number | undefined) ?? 0}
                        onChange={e => updateField(key as keyof MonthlyFinancial, Number(e.target.value))}
                        className="h-8 text-xs" />
                    </div>
                  ))}
                </div>
              </div>

              {/* 財務 */}
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">財務・その他</p>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['loanRepayment',       'ローン返済（元金）', '月次元金返済額'],
                    ['loanInterest',        'ローン返済（利息）', '月次利息支払額'],
                    ['depreciationMonthly', '減価償却（月次）',   '会計上の費用'],
                  ] as const).map(([key, label, hint]) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-xs flex items-baseline gap-1">
                        <span>{label}</span>
                        <span className="text-[9px] text-gray-400">{hint}</span>
                      </Label>
                      <Input
                        type="number"
                        value={(editForm[key] as number | undefined) ?? 0}
                        onChange={e => updateField(key as keyof MonthlyFinancial, Number(e.target.value))}
                        className="h-8 text-xs" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Live preview */}
              <div className="bg-slate-50 rounded p-3 text-xs grid grid-cols-4 gap-2">
                <div>
                  <p className="text-gray-400">収入合計</p>
                  <p className="font-bold text-blue-700">{fmtJPY(calcMonthlyTotalIncome(editForm))}</p>
                </div>
                <div>
                  <p className="text-gray-400">経費合計</p>
                  <p className="font-bold text-red-700">{fmtJPY(calcMonthlyOpex(editForm))}</p>
                </div>
                <div>
                  <p className="text-gray-400">NOI</p>
                  <p className="font-bold text-emerald-700">{fmtJPY(calcMonthlyNOI(editForm))}</p>
                </div>
                <div>
                  <p className="text-gray-400">CF</p>
                  <p className="font-bold text-violet-700">{fmtJPY(calcMonthlyCF(editForm))}</p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => { setEditing(null); setEditForm(null) }} className="text-xs">キャンセル</Button>
                <Button size="sm" onClick={handleEditSave} className="text-xs">保存</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
