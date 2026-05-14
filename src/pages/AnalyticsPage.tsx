import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcCCR } from '@/utils/calculators'
import { fmtJPY, fmtPct } from '@/utils/formatters'

const COLORS = ['#3b82f6', '#f97316', '#22c55e', '#8b5cf6', '#f59e0b']

export default function AnalyticsPage() {
  const { properties } = usePropertyStore()
  const { financials } = useFinancialStore()

  const yieldData = useMemo(() =>
    properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const annualIncome = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / pFin.length * 12 : 0
      const annualNOI = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12 : 0
      const grossYield = p.acquisitionCostJPY ? (annualIncome / p.acquisitionCostJPY) * 100 : 0
      const netYield = p.acquisitionCostJPY ? (annualNOI / p.acquisitionCostJPY) * 100 : 0
      return {
        name: p.name.slice(0, 8),
        表面利回り: Math.round(grossYield * 100) / 100,
        実質利回り: Math.round(netYield * 100) / 100,
      }
    }),
    [properties, financials]
  )

  const noiData = useMemo(() =>
    properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const annualNOI = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12 : 0
      const annualCF = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / pFin.length * 12 : 0
      return {
        name: p.name.slice(0, 8),
        NOI: Math.round(annualNOI / 10_000),
        CF: Math.round(annualCF / 10_000),
      }
    }),
    [properties, financials]
  )

  const typeData = useMemo(() => {
    const map: Record<string, number> = {}
    properties.forEach(p => { map[p.category] = (map[p.category] ?? 0) + p.acquisitionCostJPY })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [properties])

  const locationData = useMemo(() => {
    const domestic = properties.filter(p => p.location === '国内').reduce((s, p) => s + p.acquisitionCostJPY, 0)
    const overseas = properties.filter(p => p.location === '海外').reduce((s, p) => s + p.acquisitionCostJPY, 0)
    return [
      { name: '国内', value: domestic },
      { name: '海外', value: overseas },
    ]
  }, [properties])

  const trendData = useMemo(() => {
    const months: [number, number][] = [
      [2025,5],[2025,6],[2025,7],[2025,8],[2025,9],[2025,10],
      [2025,11],[2025,12],[2026,1],[2026,2],[2026,3],[2026,4],
    ]
    return months.map(([year, month]) => {
      const mFin = financials.filter(f => f.year === year && f.month === month)
      return {
        label: `${month}月`,
        NOI: Math.round(mFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / 10_000),
        CF: Math.round(mFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / 10_000),
      }
    })
  }, [financials])

  const summaryTable = useMemo(() =>
    properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const annualIncome = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / pFin.length * 12 : 0
      const annualNOI = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12 : 0
      const annualCF = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / pFin.length * 12 : 0
      const netYield = p.acquisitionCostJPY ? (annualNOI / p.acquisitionCostJPY) * 100 : 0
      const ccr = calcCCR(annualCF, p)
      const unrealized = p.currentValuation - p.acquisitionCostJPY
      return { p, annualIncome, annualNOI, annualCF, netYield, ccr, unrealized }
    }),
    [properties, financials]
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Yield comparison */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">利回り比較（物件別）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={yieldData} margin={{ top: 5, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(2)}%`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="表面利回り" fill="#93c5fd" radius={[2, 2, 0, 0]} />
                <Bar dataKey="実質利回り" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* NOI/CF bar */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">年間NOI・CF比較（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={noiData} margin={{ top: 5, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="NOI" fill="#22c55e" radius={[2, 2, 0, 0]} />
                <Bar dataKey="CF" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Portfolio distribution */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">物件タイプ別構成（取得価格）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={180}>
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" outerRadius={70} dataKey="value" labelLine={false}>
                    {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [fmtJPY(v), '']} contentStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {typeData.map((d, i) => {
                  const total = typeData.reduce((s, x) => s + x.value, 0)
                  return (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-xs text-gray-600 flex-1 truncate">{d.name}</span>
                      <span className="text-xs font-semibold">{((d.value / total) * 100).toFixed(0)}%</span>
                    </div>
                  )
                })}
                <div className="mt-2 pt-2 border-t border-gray-100">
                  {locationData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: i === 0 ? '#3b82f6' : '#f97316' }} />
                      <span className="text-xs text-gray-500 flex-1">{d.name}</span>
                      <span className="text-xs font-semibold">{fmtJPY(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* NOI/CF trend */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">月次NOI・CF推移（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="NOI" stroke="#22c55e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="CF" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Summary table */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">物件別収益サマリー</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名','種別','取得価格','現在評価','含み益','年間収入','年間NOI','年間CF','実質利回り','CCR'].map(h => (
                  <th key={h} className="px-3 py-2 text-right first:text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summaryTable.map(({ p, annualIncome, annualNOI, annualCF, netYield, ccr, unrealized }, i) => (
                <tr key={p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-2 font-medium text-gray-800">{p.name}</td>
                  <td className="px-3 py-2 text-gray-600">{p.category}</td>
                  <td className="px-3 py-2 text-right">{fmtJPY(p.acquisitionCostJPY)}</td>
                  <td className="px-3 py-2 text-right">{fmtJPY(p.currentValuation)}</td>
                  <td className={`px-3 py-2 text-right font-medium ${unrealized >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{fmtJPY(unrealized)}</td>
                  <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(annualIncome)}</td>
                  <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(annualNOI)}</td>
                  <td className="px-3 py-2 text-right text-violet-700">{fmtJPY(annualCF)}</td>
                  <td className="px-3 py-2 text-right">
                    <span className={`font-bold ${netYield >= 6 ? 'text-emerald-600' : netYield >= 4 ? 'text-blue-600' : 'text-gray-600'}`}>
                      {fmtPct(netYield)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={`font-bold ${ccr >= 8 ? 'text-emerald-600' : ccr >= 4 ? 'text-blue-600' : 'text-gray-600'}`}>
                      {fmtPct(ccr)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
