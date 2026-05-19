import { useEffect, useState } from 'react'
import { AlertCircle, Building2, JapaneseYen, TrendingUp, Wallet, Activity, AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { api, type DashboardKpi } from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy } from '@/utils/currency'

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

export default function DashboardPage() {
  const [kpi, setKpi] = useState<DashboardKpi | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    api.dashboard().then(setKpi).catch((e) => setErr(String(e)))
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
  if (!kpi) return <div className="text-sm text-gray-500">読み込み中...</div>

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-xs text-gray-500">ポートフォリオ全体の運用状況</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi icon={Building2}   color="bg-blue-500"    label="保有物件数"     value={`${kpi.propertyCount} 件`}        sub={`稼働中 ${kpi.occupiedLeases} 件`} />
        <Kpi icon={JapaneseYen} color="bg-emerald-500" label="総取得額"       value={fmtJpy(kpi.totalAcquisitionCost)} sub={`簿価 ${fmtJpy(kpi.totalBookValue)}`} />
        <Kpi icon={Wallet}      color="bg-orange-500"  label="年間賃料"       value={fmtJpy(kpi.annualRent)}           sub={`今月 ${fmtJpy(kpi.monthlyRentIncome)}`} />
        <Kpi icon={TrendingUp}  color="bg-purple-500"  label="平均表面利回り" value={fmtPct(kpi.avgGrossYield)}        sub={`NOI ${fmtPct(kpi.avgNoiYield)}`} />
        <Kpi icon={Activity}    color="bg-cyan-600"    label="年間NOI"        value={fmtJpy(kpi.totalNoi)}             sub={`CF ${fmtJpy(kpi.totalCashFlow)}`} />
        <Kpi icon={AlertTriangle} color="bg-amber-500" label="60日内更新"     value={`${kpi.leasesExpiringIn60Days} 件`} sub="リース更新期限" />
        <Kpi icon={Building2}   color="bg-rose-500"    label="空室数"         value={`${kpi.vacantCount} 件`}          sub="未契約物件" />
        <Kpi icon={TrendingUp}  color="bg-slate-600"   label="簿価利回り"     value={fmtPct(kpi.avgBookYield)}         sub="簿価ベース" />
      </div>
    </div>
  )
}
