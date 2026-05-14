import { useState, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Download } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
  const { financials, getByPropertyYear } = useFinancialStore()

  const [selectedPropId, setSelectedPropId] = useState<string>(propertyId ?? 'all')
  const [selectedYear, setSelectedYear] = useState<number>(2026)

  const selectedProp = properties.find(p => p.id === selectedPropId)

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
    keyMoney:        viewFinancials.reduce((s, f) => s + (f.keyMoneyIncome ?? 0), 0),
    renewalIncome:   viewFinancials.reduce((s, f) => s + (f.renewalFeeIncome ?? 0), 0),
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
      '年月','賃料収入','共益費','駐車場収入','礼金収入','更新料収入','その他収入',
      '管理費','修繕費','保険料','固定資産税','都市計画税','管理費(区分)','水道光熱費','清掃費','その他経費',
      'ローン元金','ローン利息','減価償却',
      '収入合計','経費合計','NOI','CF',
    ]
    const rows = viewFinancials.map(f => [
      `${f.year}/${f.month}`,
      f.rentalIncome, f.commonAreaFee, f.parkingIncome,
      f.keyMoneyIncome ?? 0, f.renewalFeeIncome ?? 0, f.otherIncome,
      f.managementFee, f.repairFee, f.insuranceFee, f.propertyTax,
      f.cityPlanningTax ?? 0, f.hoaFee ?? 0, f.waterUtility ?? 0, f.cleaningFee ?? 0, f.otherExpenses,
      f.loanRepayment, f.loanInterest, f.depreciationMonthly,
      calcMonthlyTotalIncome(f), calcMonthlyOpex(f), calcMonthlyNOI(f), calcMonthlyCF(f),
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

      {/* KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: '年間収入合計', value: fmtJPY(annual.income), color: 'text-blue-700', bg: 'bg-blue-50' },
          { label: 'NOI（年間）',  value: fmtJPY(annual.noi),    color: 'text-emerald-700', bg: 'bg-emerald-50' },
          { label: 'CF（年間）',   value: fmtJPY(annual.cf),     color: 'text-violet-700', bg: 'bg-violet-50' },
          { label: selectedProp ? '実質利回り' : '—', value: selectedProp ? fmtPct(netYield) : '—', color: 'text-orange-700', bg: 'bg-orange-50' },
        ].map(k => (
          <Card key={k.label}>
            <CardContent className="p-4">
              <p className="text-[10px] text-gray-400 mb-1">{k.label}</p>
              <p className={cn('text-sm font-bold', k.color)}>{k.value}</p>
              {k.label === '実質利回り' && selectedProp && (
                <p className="text-[10px] text-gray-400 mt-0.5">表面 {fmtPct(grossYield)}</p>
              )}
            </CardContent>
          </Card>
        ))}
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
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">月次収支詳細（{selectedYear}年）</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[1100px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-3 py-2 text-left sticky left-0 bg-slate-800">年月</th>
                <th className="px-3 py-2 text-right">賃料収入</th>
                <th className="px-3 py-2 text-right">共益費・他</th>
                <th className="px-3 py-2 text-right text-amber-300">礼金・更新</th>
                <th className="px-3 py-2 text-right text-blue-300 font-bold">収入合計</th>
                <th className="px-3 py-2 text-right">管理費</th>
                <th className="px-3 py-2 text-right">修繕費</th>
                <th className="px-3 py-2 text-right">税・保険</th>
                <th className="px-3 py-2 text-right">管理費(区分)</th>
                <th className="px-3 py-2 text-right">水道・清掃</th>
                <th className="px-3 py-2 text-right text-red-300">経費合計</th>
                <th className="px-3 py-2 text-right text-emerald-300 font-bold">NOI</th>
                <th className="px-3 py-2 text-right">ローン</th>
                <th className="px-3 py-2 text-right text-violet-300 font-bold">CF</th>
              </tr>
            </thead>
            <tbody>
              {viewFinancials.map((f, i) => {
                const income  = calcMonthlyTotalIncome(f)
                const opex    = calcMonthlyOpex(f)
                const noi     = calcMonthlyNOI(f)
                const cf      = calcMonthlyCF(f)
                const taxIns  = f.insuranceFee + f.propertyTax + (f.cityPlanningTax ?? 0)
                const waterCl = (f.waterUtility ?? 0) + (f.cleaningFee ?? 0)
                const keyRen  = (f.keyMoneyIncome ?? 0) + (f.renewalFeeIncome ?? 0)
                return (
                  <tr key={f.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-1.5 font-medium sticky left-0 bg-inherit">{f.year}/{f.month}月</td>
                    <td className="px-3 py-1.5 text-right">{fmtJPY(f.rentalIncome)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-500">{fmtJPY(f.commonAreaFee + f.parkingIncome + f.otherIncome)}</td>
                    <td className="px-3 py-1.5 text-right text-amber-700">{keyRen > 0 ? fmtJPY(keyRen) : '—'}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-blue-700">{fmtJPY(income)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.managementFee)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.repairFee)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(taxIns)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{(f.hoaFee ?? 0) > 0 ? fmtJPY(f.hoaFee!) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{waterCl > 0 ? fmtJPY(waterCl) : '—'}</td>
                    <td className="px-3 py-1.5 text-right text-red-700">{fmtJPY(opex)}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-emerald-700">{fmtJPY(noi)}</td>
                    <td className="px-3 py-1.5 text-right text-gray-600">{fmtJPY(f.loanRepayment + f.loanInterest)}</td>
                    <td className="px-3 py-1.5 text-right font-bold text-violet-700">{fmtJPY(cf)}</td>
                  </tr>
                )
              })}
              {/* Totals row */}
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
                <td className="px-3 py-2 sticky left-0 bg-slate-100">合計</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.rent)}</td>
                <td className="px-3 py-2 text-right text-gray-600">{fmtJPY(annual.income - annual.rent - annual.keyMoney - annual.renewalIncome)}</td>
                <td className="px-3 py-2 text-right text-amber-700">{(annual.keyMoney + annual.renewalIncome) > 0 ? fmtJPY(annual.keyMoney + annual.renewalIncome) : '—'}</td>
                <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(annual.income)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.mgmt)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.repair)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.tax)}</td>
                <td className="px-3 py-2 text-right">{annual.hoa > 0 ? fmtJPY(annual.hoa) : '—'}</td>
                <td className="px-3 py-2 text-right">{(annual.water + annual.cleaning) > 0 ? fmtJPY(annual.water + annual.cleaning) : '—'}</td>
                <td className="px-3 py-2 text-right text-red-700">{fmtJPY(annual.opex)}</td>
                <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(annual.noi)}</td>
                <td className="px-3 py-2 text-right">{fmtJPY(annual.loan)}</td>
                <td className="px-3 py-2 text-right text-violet-700">{fmtJPY(annual.cf)}</td>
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
                ['共益費・駐車場', annual.income - annual.rent - annual.keyMoney - annual.renewalIncome],
                ['礼金収入',   annual.keyMoney],
                ['更新料収入', annual.renewalIncome],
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
                ['固定・都市計画税', annual.tax],
                ['管理費（区分）', annual.hoa],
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
                ['水道光熱費', annual.water],
                ['清掃費',     annual.cleaning],
                ['その他経費', annual.opex - annual.mgmt - annual.repair - annual.tax - annual.hoa - annual.water - annual.cleaning],
              ].map(([l, v]) => (v as number) > 0 && (
                <div key={l as string} className="flex justify-between py-0.5 border-b border-gray-50">
                  <span className="text-gray-500">{l}</span>
                  <span className="font-medium">{fmtJPY(v as number)}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="font-semibold text-gray-700 mb-1.5">財務コスト</p>
              {[
                ['ローン返済計', annual.loan],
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
    </div>
  )
}
