import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  Building2, TrendingUp, TrendingDown, DollarSign,
  AlertCircle, Wrench, ArrowRight, Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { useLeaseStore } from '@/store/leaseStore'
import { useRepairStore } from '@/store/repairStore'
import { useNotificationStore } from '@/store/notificationStore'
import { calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcOccupancyRate, calcVacancyLoss } from '@/utils/calculators'
import { fmtJPY, fmtPct, daysUntil } from '@/utils/formatters'
import { cn } from '@/utils/cn'

const PIE_COLORS = ['#3b82f6', '#f97316', '#22c55e', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899']

const CATEGORY_MAP: Record<string, string> = {
  '区分マンション': '区分マンション',
  '一棟マンション': '一棟マンション',
  '戸建': '戸建',
  '店舗': '店舗',
  '事務所': '事務所',
  'ホテルコンド': 'ホテルコンド',
  '社員寮': '社員寮',
}

function KPICard({
  title, value, sub, icon: Icon, color, bgColor, trend,
}: {
  title: string; value: string; sub?: string; icon: React.ElementType
  color: string; bgColor: string; trend?: number
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', bgColor)}>
            <Icon size={17} className={color} />
          </div>
          {trend !== undefined && (
            <div className={cn('flex items-center gap-0.5 text-xs font-medium', trend >= 0 ? 'text-emerald-600' : 'text-red-500')}>
              {trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {Math.abs(trend).toFixed(1)}%
            </div>
          )}
        </div>
        <p className="text-xs text-gray-500 mb-0.5">{title}</p>
        <p className="text-base font-bold text-gray-900">{value}</p>
        {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { properties } = usePropertyStore()
  const { financials } = useFinancialStore()
  const { leases, getExpiringLeases } = useLeaseStore()
  const { repairs } = useRepairStore()
  const { notifications, markRead } = useNotificationStore()

  const expiringLeases = getExpiringLeases(90)
  const pendingRepairs = repairs.filter(r => r.status === 'planned' || r.status === 'in_progress')
  const unreadNotifs = notifications.filter(n => !n.read)

  // Portfolio KPIs
  const kpi = useMemo(() => {
    const totalAcq = properties.reduce((s, p) => s + p.acquisitionCostJPY, 0)
    const totalVal = properties.reduce((s, p) => s + p.currentValuation, 0)
    const totalLoan = properties.reduce((s, p) => s + p.loanBalance, 0)

    const recentYear = 2026; const recentMonth = 4
    const recent = financials.filter(f => f.year === recentYear && f.month === recentMonth)
    const monthlyIncome = recent.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0)
    const monthlyNOI = recent.reduce((s, f) => s + calcMonthlyNOI(f), 0)
    const monthlyCF = recent.reduce((s, f) => s + calcMonthlyCF(f), 0)
    const avgYield = properties.length
      ? properties.reduce((s, p) => {
          const pFin = financials.filter(f => f.propertyId === p.id)
          if (pFin.length === 0) return s
          const annualNOI = pFin.reduce((a, f) => a + calcMonthlyNOI(f), 0) / pFin.length * 12
          return s + (annualNOI / p.acquisitionCostJPY) * 100
        }, 0) / properties.length
      : 0

    // Occupancy & vacancy loss
    const totalUnits = properties.reduce((s, p) => s + (p.totalUnits ?? p.ownedUnits ?? 1), 0)
    const occupancyRate = calcOccupancyRate(leases, totalUnits)
    const vacancyLoss = calcVacancyLoss(leases, properties)

    return { totalAcq, totalVal, totalLoan, monthlyIncome, monthlyNOI, monthlyCF, avgYield, unrealized: totalVal - totalAcq, occupancyRate, vacancyLoss }
  }, [properties, financials, leases])

  // Monthly trend (12 months)
  const trendData = useMemo(() => {
    const months: [number, number][] = [
      [2025,5],[2025,6],[2025,7],[2025,8],[2025,9],[2025,10],
      [2025,11],[2025,12],[2026,1],[2026,2],[2026,3],[2026,4],
    ]
    return months.map(([year, month]) => {
      const mFin = financials.filter(f => f.year === year && f.month === month)
      return {
        label: `${month}月`,
        収入: Math.round(mFin.reduce((s, f) => s + calcMonthlyTotalIncome(f), 0) / 10_000),
        NOI: Math.round(mFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / 10_000),
        CF: Math.round(mFin.reduce((s, f) => s + calcMonthlyCF(f), 0) / 10_000),
      }
    })
  }, [financials])

  // Category distribution
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {}
    properties.forEach(p => {
      const key = CATEGORY_MAP[p.category] ?? p.category
      map[key] = (map[key] ?? 0) + p.acquisitionCostJPY
    })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [properties])

  // Property yield ranking
  const yieldData = useMemo(() =>
    properties.map(p => {
      const pFin = financials.filter(f => f.propertyId === p.id)
      const annualNOI = pFin.length ? pFin.reduce((s, f) => s + calcMonthlyNOI(f), 0) / pFin.length * 12 : 0
      const netYield = p.acquisitionCostJPY ? (annualNOI / p.acquisitionCostJPY) * 100 : 0
      return { name: p.name.slice(0, 10), netYield: Math.round(netYield * 10) / 10 }
    }).sort((a, b) => b.netYield - a.netYield),
    [properties, financials]
  )

  const vacantCount = properties.filter(p => p.status === '空室あり').length

  return (
    <div className="space-y-5">
      {/* KPI Row — 5 cols × 2 rows at xl */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KPICard title="登録物件数" value={`${properties.length}件`}
          icon={Building2} color="text-blue-600" bgColor="bg-blue-50"
          sub={vacantCount > 0 ? `空室 ${vacantCount}件` : '全室入居中'} />
        <KPICard title="総取得価格" value={`${(kpi.totalAcq / 1e8).toFixed(1)}億`}
          icon={DollarSign} color="text-slate-600" bgColor="bg-slate-100"
          sub={`評価額 ${(kpi.totalVal / 1e8).toFixed(1)}億`} />
        <KPICard title="含み益" value={fmtJPY(kpi.unrealized)}
          icon={kpi.unrealized >= 0 ? TrendingUp : TrendingDown}
          color={kpi.unrealized >= 0 ? 'text-emerald-600' : 'text-red-500'}
          bgColor={kpi.unrealized >= 0 ? 'bg-emerald-50' : 'bg-red-50'}
          trend={kpi.totalAcq ? (kpi.unrealized / kpi.totalAcq) * 100 : 0} />
        <KPICard title="ローン残高" value={`${(kpi.totalLoan / 1e8).toFixed(1)}億`}
          icon={TrendingDown} color="text-orange-600" bgColor="bg-orange-50"
          sub={`LTV ${kpi.totalVal ? ((kpi.totalLoan / kpi.totalVal) * 100).toFixed(1) : 0}%`} />
        <KPICard title="稼働率" value={fmtPct(kpi.occupancyRate, 1)}
          icon={Users} color="text-teal-600" bgColor="bg-teal-50"
          sub={`空室ロス ${fmtJPY(kpi.vacancyLoss)}/月`} />
        <KPICard title="月次収入" value={fmtJPY(kpi.monthlyIncome)}
          icon={DollarSign} color="text-blue-600" bgColor="bg-blue-50" trend={2.3} />
        <KPICard title="月次NOI" value={fmtJPY(kpi.monthlyNOI)}
          icon={TrendingUp} color="text-emerald-600" bgColor="bg-emerald-50" trend={1.8} />
        <KPICard title="月次CF" value={fmtJPY(kpi.monthlyCF)}
          icon={TrendingUp} color="text-violet-600" bgColor="bg-violet-50" trend={3.1} />
        <KPICard title="平均実質利回り" value={fmtPct(kpi.avgYield)}
          icon={BarChart3Icon} color="text-orange-600" bgColor="bg-orange-50" />
        <KPICard title="修繕対応中" value={`${pendingRepairs.length}件`}
          icon={Wrench} color="text-amber-600" bgColor="bg-amber-50"
          sub="計画中・進行中" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">月次収益推移（万円）</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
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

        {/* Category Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">物件タイプ別（取得価格）</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                  fontSize={9}>
                  {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [fmtJPY(v), '']} contentStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Yield ranking */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">実質利回りランキング</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={yieldData} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={70} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(2)}%`, '実質利回り']} contentStyle={{ fontSize: 11 }} />
                <Bar dataKey="netYield" radius={[0, 3, 3, 0]}>
                  {yieldData.map((d, i) => (
                    <Cell key={i} fill={d.netYield >= 6 ? '#22c55e' : d.netYield >= 4 ? '#3b82f6' : '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Expiring leases */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-gray-700">契約満了予定（90日以内）</CardTitle>
            <button onClick={() => navigate('/leases')} className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5">
              一覧 <ArrowRight size={10} />
            </button>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {expiringLeases.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">満了予定の契約はありません</p>
            ) : expiringLeases.slice(0, 4).map(l => {
              const days = daysUntil(l.endDate)
              return (
                <div key={l.id} onClick={() => navigate('/leases')}
                  className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0 cursor-pointer hover:bg-gray-50 rounded px-1 -mx-1">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{l.tenantName}</p>
                    <p className="text-[10px] text-gray-400 truncate">{l.unit ?? '—'}</p>
                  </div>
                  <Badge variant={days <= 30 ? 'destructive' : days <= 60 ? 'warning' : 'secondary'}
                    className="text-[9px] shrink-0 ml-2">
                    {days}日後
                  </Badge>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-gray-700">未読通知</CardTitle>
            <button onClick={() => navigate('/notifications')} className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5">
              すべて <ArrowRight size={10} />
            </button>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {unreadNotifs.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">未読通知はありません</p>
            ) : unreadNotifs.slice(0, 4).map(n => (
              <div key={n.id}
                onClick={() => { markRead(n.id); navigate(n.actionUrl ?? '/notifications') }}
                className="flex items-start gap-2 py-1.5 border-b border-gray-50 last:border-0 cursor-pointer hover:bg-gray-50 rounded px-1 -mx-1">
                <AlertCircle size={13} className={n.priority === 'high' ? 'text-red-500 mt-0.5 shrink-0' : 'text-yellow-500 mt-0.5 shrink-0'} />
                <p className="text-[11px] text-gray-700 leading-tight line-clamp-2">{n.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Pending repairs alert */}
      {pendingRepairs.length > 0 && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3 cursor-pointer hover:bg-amber-100 transition-colors"
          onClick={() => navigate('/repairs')}>
          <Wrench size={15} className="text-amber-600 shrink-0" />
          <p className="text-xs text-amber-800">
            <span className="font-semibold">{pendingRepairs.length}件</span> の修繕作業が進行中または計画中です。
          </p>
          <ArrowRight size={13} className="text-amber-600 ml-auto shrink-0" />
        </div>
      )}
    </div>
  )
}

// Inline icon since we can't import BarChart3 as a component prop directly
function BarChart3Icon({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}
