import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { TrendingUp, Award, Building2, MapPin } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { useLeaseStore } from '@/store/leaseStore'
import {
  calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcMonthlyOpex,
  calcOccupancyRate, calcVacancyLoss,
} from '@/utils/calculators'
import { fmtJPY, fmtPct } from '@/utils/formatters'
import { cn } from '@/utils/cn'

const COLORS = ['#3b82f6', '#f97316', '#22c55e', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899']

export default function AnalyticsPage() {
  const { properties } = usePropertyStore()
  const { financials } = useFinancialStore()
  const { leases } = useLeaseStore()

  /* ---------- Per-property metrics (核心計算) ---------- */
  const propertyMetrics = useMemo(() =>
    properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const months = pFin.length || 1
      const annualizer = 12 / months

      // 年間収入・運営費用・NOI・CF
      const annualRent     = pFin.reduce((s, f) => s + f.rentalIncome, 0) * annualizer
      const annualIncome   = pFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) * annualizer
      const annualOpex     = pFin.reduce((s, f) => s + calcMonthlyOpex(f), 0) * annualizer
      const annualNOI      = pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) * annualizer
      const annualCF       = pFin.reduce((s, f) => s + calcMonthlyCF(f), 0) * annualizer

      // 利回り (formulas)
      const grossYield = p.acquisitionCostJPY > 0 ? (annualRent / p.acquisitionCostJPY) * 100 : 0     // 年間賃料収入 ÷ 購入価格 × 100
      const netYield   = p.acquisitionCostJPY > 0 ? (annualNOI / p.acquisitionCostJPY) * 100 : 0       // 年間NOI ÷ 総取得価格 × 100
      const noiYield   = netYield                                                                     // NOI ÷ 総取得価格 × 100

      // 稼働率: per property
      const pLeases   = leases.filter(l => l.propertyId === p.id)
      const totalU    = p.totalUnits ?? p.ownedUnits ?? 1
      const occupancy = calcOccupancyRate(pLeases, totalU)

      // 空室損失: 想定満室賃料 − 実収入 (annual basis)
      const activeLeases = pLeases.filter(l => l.status === '契約中' || l.status === '退去予定')
      const avgRent = activeLeases.length > 0
        ? activeLeases.reduce((s, l) => s + l.monthlyRent, 0) / activeLeases.length
        : 0
      const potentialAnnual = avgRent * totalU * 12
      const vacancyLoss = Math.max(0, potentialAnnual - annualRent)

      return {
        p,
        annualRent, annualIncome, annualOpex, annualNOI, annualCF,
        grossYield, netYield, noiYield,
        occupancy, vacancyLoss,
      }
    }),
    [properties, financials, leases]
  )

  /* ---------- ポートフォリオ集計 ---------- */
  const portfolio = useMemo(() => {
    const totalAcq    = properties.reduce((s, p) => s + p.acquisitionCostJPY, 0)
    const annualRent  = propertyMetrics.reduce((s, m) => s + m.annualRent, 0)
    const annualIncome= propertyMetrics.reduce((s, m) => s + m.annualIncome, 0)
    const annualOpex  = propertyMetrics.reduce((s, m) => s + m.annualOpex, 0)
    const annualNOI   = propertyMetrics.reduce((s, m) => s + m.annualNOI, 0)
    const annualCF    = propertyMetrics.reduce((s, m) => s + m.annualCF, 0)
    const vacancyLoss = propertyMetrics.reduce((s, m) => s + m.vacancyLoss, 0)

    const grossYield  = totalAcq > 0 ? (annualRent / totalAcq) * 100 : 0
    const netYield    = totalAcq > 0 ? (annualNOI / totalAcq) * 100 : 0
    const noiYield    = netYield

    const totalUnits  = properties.reduce((s, p) => s + (p.totalUnits ?? p.ownedUnits ?? 1), 0)
    const occupancy   = calcOccupancyRate(leases, totalUnits)
    const portfolioVacancyLoss = calcVacancyLoss(leases, properties) * 12

    return {
      totalAcq, annualRent, annualIncome, annualOpex, annualNOI, annualCF,
      grossYield, netYield, noiYield, occupancy,
      vacancyLoss: vacancyLoss || portfolioVacancyLoss,
    }
  }, [properties, leases, propertyMetrics])

  /* ---------- 月次推移 ---------- */
  const monthlyTrend = useMemo(() => {
    const months: [number, number][] = [
      [2025,5],[2025,6],[2025,7],[2025,8],[2025,9],[2025,10],
      [2025,11],[2025,12],[2026,1],[2026,2],[2026,3],[2026,4],
    ]
    return months.map(([year, month]) => {
      const mFin = financials.filter(f => f.year === year && f.month === month)
      return {
        label: `${year % 100}/${month}`,
        収入: Math.round(mFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / 10_000),
        NOI:  Math.round(mFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / 10_000),
        CF:   Math.round(mFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / 10_000),
      }
    })
  }, [financials])

  /* ---------- 年次推移 ---------- */
  const yearlyTrend = useMemo(() => {
    const years = [...new Set(financials.map(f => f.year))].sort()
    return years.map(year => {
      const yFin = financials.filter(f => f.year === year)
      return {
        label: `${year}年`,
        収入: Math.round(yFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / 10_000),
        支出: Math.round(yFin.reduce((s, f) => s + calcMonthlyOpex(f), 0) / 10_000),
        NOI:  Math.round(yFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / 10_000),
        CF:   Math.round(yFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / 10_000),
      }
    })
  }, [financials])

  /* ---------- エリア別比較（都道府県・国） ---------- */
  const areaData = useMemo(() => {
    const map: Record<string, { acq: number; rent: number; noi: number; count: number }> = {}
    propertyMetrics.forEach(m => {
      const key = m.p.location === '海外' ? `${m.p.country}` : m.p.prefecture
      if (!map[key]) map[key] = { acq: 0, rent: 0, noi: 0, count: 0 }
      map[key].acq  += m.p.acquisitionCostJPY
      map[key].rent += m.annualRent
      map[key].noi  += m.annualNOI
      map[key].count++
    })
    return Object.entries(map).map(([area, v]) => ({
      area,
      件数: v.count,
      取得価格: v.acq,
      年間賃料: v.rent,
      年間NOI: v.noi,
      実質利回り: v.acq > 0 ? (v.noi / v.acq) * 100 : 0,
    })).sort((a, b) => b.取得価格 - a.取得価格)
  }, [propertyMetrics])

  /* ---------- ランキング ---------- */
  const rentRanking = useMemo(
    () => [...propertyMetrics].sort((a, b) => b.annualRent - a.annualRent),
    [propertyMetrics]
  )
  const noiRanking = useMemo(
    () => [...propertyMetrics].sort((a, b) => b.annualNOI - a.annualNOI),
    [propertyMetrics]
  )
  const cfRanking = useMemo(
    () => [...propertyMetrics].sort((a, b) => b.annualCF - a.annualCF),
    [propertyMetrics]
  )

  /* ---------- KPI Card config ---------- */
  const kpis = [
    { label: '平均表面利回り', value: fmtPct(portfolio.grossYield),                formula: '年間賃料収入 ÷ 購入価格 × 100', color: 'text-blue-700' },
    { label: '平均実質利回り', value: fmtPct(portfolio.netYield),                  formula: '年間NOI ÷ 総取得価格 × 100',   color: 'text-emerald-700' },
    { label: 'ポートフォリオNOI', value: fmtJPY(portfolio.annualNOI),              formula: '総収入 − 運営費用',           color: 'text-emerald-700' },
    { label: 'NOI利回り',     value: fmtPct(portfolio.noiYield),                  formula: 'NOI ÷ 総取得価格 × 100',       color: 'text-teal-700' },
    { label: '年間キャッシュフロー', value: fmtJPY(portfolio.annualCF),            formula: '収入 − 支出 − ローン返済',      color: 'text-violet-700' },
    { label: '稼働率',        value: fmtPct(portfolio.occupancy, 1),               formula: '稼働日数 ÷ 対象期間日数 × 100', color: 'text-cyan-700' },
    { label: '年間空室損失',  value: fmtJPY(portfolio.vacancyLoss),                formula: '想定満室賃料 − 実収入',         color: 'text-orange-700' },
    { label: '登録物件数',    value: `${properties.length}件`,                      formula: 'ポートフォリオ規模',            color: 'text-slate-700' },
  ]

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="flex items-center gap-2">
        <TrendingUp size={16} className="text-gray-700" />
        <span className="text-sm font-semibold text-gray-800">利回り・投資指標</span>
        <span className="text-[10px] text-gray-400 ml-1">自動集計</span>
      </div>

      {/* Investment KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(k => (
          <Card key={k.label}>
            <CardContent className="p-4">
              <p className="text-[10px] text-gray-400 mb-1">{k.label}</p>
              <p className={cn('text-base font-bold', k.color)}>{k.value}</p>
              <p className="text-[9px] text-gray-400 mt-1 bg-gray-50 rounded px-1.5 py-0.5 inline-block">{k.formula}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 物件別利回り一覧 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Building2 size={13} className="text-gray-500" />
            物件別利回り一覧
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs min-w-[1100px]">
            <thead className="bg-slate-800 text-white">
              <tr>
                {['物件名','種別','取得価格','年間賃料','年間NOI','年間CF','表面利回り','実質利回り','NOI利回り','稼働率','空室損失'].map(h => (
                  <th key={h} className="px-3 py-2 text-right first:text-left font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {propertyMetrics.map((m, i) => (
                <tr key={m.p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-2 font-medium text-gray-800">{m.p.name}</td>
                  <td className="px-3 py-2 text-gray-600">{m.p.category}</td>
                  <td className="px-3 py-2 text-right">{fmtJPY(m.p.acquisitionCostJPY)}</td>
                  <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(m.annualRent)}</td>
                  <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(m.annualNOI)}</td>
                  <td className="px-3 py-2 text-right text-violet-700">{fmtJPY(m.annualCF)}</td>
                  <td className="px-3 py-2 text-right">
                    <span className={cn('font-semibold', m.grossYield >= 7 ? 'text-emerald-600' : m.grossYield >= 5 ? 'text-blue-600' : 'text-gray-600')}>
                      {fmtPct(m.grossYield)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={cn('font-semibold', m.netYield >= 6 ? 'text-emerald-600' : m.netYield >= 4 ? 'text-blue-600' : 'text-gray-600')}>
                      {fmtPct(m.netYield)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={cn('font-semibold', m.noiYield >= 6 ? 'text-emerald-600' : m.noiYield >= 4 ? 'text-teal-600' : 'text-gray-600')}>
                      {fmtPct(m.noiYield)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={cn('font-semibold', m.occupancy >= 95 ? 'text-emerald-600' : m.occupancy >= 85 ? 'text-amber-600' : 'text-red-600')}>
                      {fmtPct(m.occupancy, 1)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-orange-700">{m.vacancyLoss > 0 ? fmtJPY(m.vacancyLoss) : '—'}</td>
                </tr>
              ))}
              {/* Total row */}
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
                <td className="px-3 py-2">合計 / 平均</td>
                <td className="px-3 py-2 text-gray-600">{properties.length}件</td>
                <td className="px-3 py-2 text-right">{fmtJPY(portfolio.totalAcq)}</td>
                <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(portfolio.annualRent)}</td>
                <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(portfolio.annualNOI)}</td>
                <td className="px-3 py-2 text-right text-violet-700">{fmtJPY(portfolio.annualCF)}</td>
                <td className="px-3 py-2 text-right">{fmtPct(portfolio.grossYield)}</td>
                <td className="px-3 py-2 text-right">{fmtPct(portfolio.netYield)}</td>
                <td className="px-3 py-2 text-right">{fmtPct(portfolio.noiYield)}</td>
                <td className="px-3 py-2 text-right">{fmtPct(portfolio.occupancy, 1)}</td>
                <td className="px-3 py-2 text-right text-orange-700">{fmtJPY(portfolio.vacancyLoss)}</td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 推移グラフ Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 月次推移グラフ */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">月次推移グラフ（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyTrend} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 9 }} />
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

        {/* 年次推移グラフ */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">年次推移グラフ（万円）</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={yearlyTrend} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="収入" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="支出" fill="#f97316" radius={[2, 2, 0, 0]} />
                <Bar dataKey="NOI"  fill="#22c55e" radius={[2, 2, 0, 0]} />
                <Bar dataKey="CF"   fill="#8b5cf6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* 物件別比較 + エリア別比較 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 物件別比較表（利回り） */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">物件別利回り比較</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={propertyMetrics.map(m => ({
                  name: m.p.name.slice(0, 8),
                  表面: Math.round(m.grossYield * 100) / 100,
                  実質: Math.round(m.netYield * 100) / 100,
                }))}
                margin={{ top: 5, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(2)}%`, '']} contentStyle={{ fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="表面" name="表面利回り" fill="#93c5fd" radius={[2, 2, 0, 0]} />
                <Bar dataKey="実質" name="実質利回り" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* エリア別比較 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <MapPin size={13} className="text-gray-500" />
              エリア別比較
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-xs">
              <thead className="bg-slate-700 text-white">
                <tr>
                  {['エリア','件数','取得価格','年間賃料','年間NOI','実質利回り'].map(h => (
                    <th key={h} className="px-3 py-2 text-right first:text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {areaData.map((a, i) => (
                  <tr key={a.area} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 font-medium">{a.area}</td>
                    <td className="px-3 py-2 text-right text-gray-600">{a.件数}件</td>
                    <td className="px-3 py-2 text-right">{fmtJPY(a.取得価格)}</td>
                    <td className="px-3 py-2 text-right text-blue-700">{fmtJPY(a.年間賃料)}</td>
                    <td className="px-3 py-2 text-right text-emerald-700">{fmtJPY(a.年間NOI)}</td>
                    <td className="px-3 py-2 text-right">
                      <span className={cn('font-semibold', a.実質利回り >= 6 ? 'text-emerald-600' : a.実質利回り >= 4 ? 'text-blue-600' : 'text-gray-600')}>
                        {fmtPct(a.実質利回り)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* ランキング Row: 賃料・NOI・CF */}
      <div>
        <p className="text-[11px] font-semibold text-gray-600 mb-2 flex items-center gap-1.5">
          <Award size={13} className="text-amber-500" />
          物件ランキング
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <RankingCard
            title="賃料収入ランキング"
            entries={rentRanking}
            valueKey="annualRent"
            valueLabel="年間賃料"
            colorClass="text-blue-700"
            barColorFn={() => '#3b82f6'}
          />
          <RankingCard
            title="NOIランキング"
            entries={noiRanking}
            valueKey="annualNOI"
            valueLabel="年間NOI"
            colorClass="text-emerald-700"
            barColorFn={v => v >= 0 ? '#22c55e' : '#ef4444'}
          />
          <RankingCard
            title="キャッシュフローランキング"
            entries={cfRanking}
            valueKey="annualCF"
            valueLabel="年間CF"
            colorClass="text-violet-700"
            barColorFn={v => v >= 0 ? '#8b5cf6' : '#ef4444'}
          />
        </div>
      </div>

      {/* 構成比 Pie */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">物件タイプ別構成（取得価格）</CardTitle></CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="40%" height={180}>
              <PieChart>
                <Pie
                  data={Object.entries(
                    properties.reduce<Record<string, number>>((m, p) => {
                      m[p.category] = (m[p.category] ?? 0) + p.acquisitionCostJPY
                      return m
                    }, {})
                  ).map(([name, value]) => ({ name, value }))}
                  cx="50%" cy="50%" outerRadius={70} dataKey="value" labelLine={false}>
                  {Object.keys(properties.reduce<Record<string, number>>((m, p) => { m[p.category] = 0; return m }, {})).map((_, i) =>
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [fmtJPY(v), '']} contentStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 grid grid-cols-2 gap-1.5">
              {Object.entries(
                properties.reduce<Record<string, number>>((m, p) => {
                  m[p.category] = (m[p.category] ?? 0) + p.acquisitionCostJPY
                  return m
                }, {})
              ).map(([name, value], i) => {
                const total = properties.reduce((s, p) => s + p.acquisitionCostJPY, 0)
                return (
                  <div key={name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-xs text-gray-600 flex-1 truncate">{name}</span>
                    <span className="text-xs font-semibold">{((value / total) * 100).toFixed(0)}%</span>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Ranking Card ---------- */
type Metric = {
  p: { id: string; name: string; category: string }
  annualRent: number
  annualNOI: number
  annualCF: number
}

function RankingCard({
  title, entries, valueKey, valueLabel, colorClass, barColorFn,
}: {
  title: string
  entries: Metric[]
  valueKey: 'annualRent' | 'annualNOI' | 'annualCF'
  valueLabel: string
  colorClass: string
  barColorFn: (v: number) => string
}) {
  const maxAbs = Math.max(1, ...entries.map(e => Math.abs(e[valueKey])))
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <span>{title}</span>
          <span className="text-[10px] font-normal text-gray-400">{valueLabel}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-1.5">
        {entries.map((m, i) => {
          const v = m[valueKey]
          const widthPct = (Math.abs(v) / maxAbs) * 100
          return (
            <div key={m.p.id} className="space-y-0.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Badge variant={i === 0 ? 'success' : i === 1 ? 'warning' : i === 2 ? 'secondary' : 'outline'}
                    className="text-[9px] w-6 justify-center shrink-0">
                    {i + 1}
                  </Badge>
                  <span className="font-medium truncate">{m.p.name}</span>
                </div>
                <span className={cn('font-bold shrink-0 ml-2', colorClass)}>{fmtJPY(v)}</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${widthPct}%`, backgroundColor: barColorFn(v) }}
                />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
