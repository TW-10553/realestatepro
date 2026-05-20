import { useEffect, useState } from 'react'
import {
  Building2, TrendingUp, JapaneseYen, Wallet, AlertCircle, Activity,
  AlertTriangle, Globe,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { api, type DashboardKpi, type YieldPortfolio } from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy, fmtUsd, isNewYork } from '@/utils/currency'

const fmtPct = (n: number | null | undefined, frac = 2) =>
  n == null ? '—' : `${(n * 100).toFixed(frac)}%`

function Kpi({ icon: Icon, label, value, sub, color }: {
  icon: React.ElementType; label: string; value: string; sub?: string; color: string
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg mb-3', color)}>
          <Icon size={17} className="text-white" />
        </div>
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <p className="text-base font-bold text-gray-900">{value}</p>
        {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

/**
 * Unified Dashboard — was previously two routes (/dashboard for KPIs,
 * /portfolio for the per-property yield table). They've been merged
 * per skills.md §"Dashboard Philosophy" (aggregate KPIs at the top,
 * detail table below).
 */
export default function DashboardPage() {
  const [kpi, setKpi] = useState<DashboardKpi | null>(null)
  const [portfolio, setPortfolio] = useState<YieldPortfolio | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.dashboard(), api.portfolio()])
      .then(([k, p]) => { setKpi(k); setPortfolio(p) })
      .catch((e) => setErr(String(e)))
  }, [])

  if (err) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-4 flex items-center gap-2 text-red-700">
          <AlertCircle size={16} />
          <div>
            <p className="font-semibold text-sm">APIに接続できません</p>
            <p className="text-xs">{err}</p>
          </div>
        </CardContent>
      </Card>
    )
  }
  if (!kpi || !portfolio) return <div className="text-sm text-gray-500">読み込み中...</div>

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-xs text-gray-500">
          ポートフォリオ KPI と物件別利回り — Live from API · 海外物件 (NY) は USD→JPY 換算
        </p>
      </div>

      {/* KPI grid (8 cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi icon={Building2}     color="bg-blue-500"    label="保有物件数"           value={`${kpi.propertyCount} 件`}           sub={`稼働中 ${kpi.occupiedLeases} / 空室 ${kpi.vacantCount}`} />
        <Kpi icon={JapaneseYen}   color="bg-emerald-500" label="総取得額"             value={fmtJpy(kpi.totalAcquisitionCost)}    sub={`簿価合計 ${fmtJpy(kpi.totalBookValue)}`} />
        <Kpi icon={Wallet}        color="bg-orange-500"  label="年間賃料 (満室時)"    value={fmtJpy(kpi.annualRent)}             sub={`今月 ${fmtJpy(kpi.monthlyRentIncome)}`} />
        <Kpi icon={TrendingUp}    color="bg-purple-500"  label="ポートフォリオ利回り" value={fmtPct(kpi.avgGrossYield)}          sub={`簿価利回り ${fmtPct(kpi.avgBookYield)}`} />
        <Kpi icon={Activity}      color="bg-cyan-600"    label="年間NOI"              value={fmtJpy(kpi.totalNoi)}               sub={`CF ${fmtJpy(kpi.totalCashFlow)}`} />
        <Kpi icon={TrendingUp}    color="bg-slate-600"   label="NOI利回り"            value={fmtPct(kpi.avgNoiYield)}            sub="NOI / 取得額" />
        <Kpi icon={AlertTriangle} color="bg-amber-500"   label="60日内更新"           value={`${kpi.leasesExpiringIn60Days} 件`} sub="リース更新期限" />
        <Kpi icon={Building2}     color="bg-rose-500"    label="空室数"               value={`${kpi.vacantCount} 件`}            sub="未契約物件" />
      </div>

      {/* Portfolio table */}
      <div>
        <h2 className="text-sm font-semibold text-gray-800 mb-2">物件別利回り</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 text-[11px]">
                    <th className="text-left  px-3 py-2 font-semibold">棟NO</th>
                    <th className="text-left  px-3 py-2 font-semibold">物件名 / 所在地</th>
                    <th className="text-right px-3 py-2 font-semibold">取得額 (現地)</th>
                    <th className="text-right px-3 py-2 font-semibold">取得額 (円)</th>
                    <th className="text-right px-3 py-2 font-semibold">簿価</th>
                    <th className="text-right px-3 py-2 font-semibold">年間賃料</th>
                    <th className="text-right px-3 py-2 font-semibold">年間NOI</th>
                    <th className="text-right px-3 py-2 font-semibold">表面利回り</th>
                    <th className="text-right px-3 py-2 font-semibold">NOI利回り</th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.items.map((r) => {
                    const ny = isNewYork(r.prefecture, r.country)
                    const isUsd = r.localCurrency === 'USD'
                    return (
                      <tr key={r.propertyId} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-2 font-medium text-gray-900">
                          <Link to={`/properties/${r.propertyId}`} className="hover:text-blue-700">
                            <div className="flex items-center gap-1">
                              {r.buildingCode}
                              {ny && <Globe size={10} className="text-blue-500" />}
                            </div>
                            <div className="text-[10px] text-gray-400">{r.roomNumber ?? '—'}</div>
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          <Link to={`/properties/${r.propertyId}`} className="hover:text-blue-700">
                            <div className="text-gray-900">{r.name}</div>
                            <div className="text-[10px] text-gray-400">
                              {ny ? `NY · ${r.country}` : `${r.prefecture ?? r.country}`}
                            </div>
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {isUsd && r.acquisitionCostLocal != null
                            ? <><span className="font-medium">{fmtUsd(r.acquisitionCostLocal)}</span>
                                <div className="text-[10px] text-gray-400">@ ¥{r.exchangeRate.toFixed(2)}</div></>
                            : <span className="text-gray-400">—</span>}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{fmtJpy(r.acquisitionCostJpy)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-600">{fmtJpy(r.bookValue)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(r.annualRent)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(r.annualNoi)}</td>
                        <td className={cn('px-3 py-2 text-right tabular-nums font-semibold',
                          (r.grossYield ?? 0) >= 0.05 ? 'text-emerald-600'
                          : (r.grossYield ?? 0) >= 0.03 ? 'text-amber-600'
                          : 'text-red-500')}>
                          {fmtPct(r.grossYield)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtPct(r.noiYield)}</td>
                      </tr>
                    )
                  })}
                  <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                    <td className="px-3 py-2" colSpan={3}>合計 / 平均 (JPY換算)</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(portfolio.totals.acquisitionCostJpy)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(portfolio.totals.bookValue)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(portfolio.totals.annualRent)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtJpy(portfolio.totals.annualNoi)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtPct(portfolio.totals.avgGrossYield)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtPct(portfolio.totals.avgNoiYield)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
