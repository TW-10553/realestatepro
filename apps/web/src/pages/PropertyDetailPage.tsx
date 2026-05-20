import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeft, AlertCircle, Globe, Pencil, Trash2, FileText, Wrench,
  ClipboardList, FolderOpen, Calculator, TrendingUp,
  Building2, MapPin, Ruler, Users, JapaneseYen, ShoppingBag, Handshake,
  Home as HomeIcon, Receipt, BarChart3, type LucideIcon,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  api, type PropertyListItem, type LeaseRow,
  type MonthlyFinancialRow, type YieldDetail,
} from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy, fmtUsd, isNewYork } from '@/utils/currency'

type Tab = '概要' | '購入情報' | 'リース' | '収益' | '経費' | '分析' | '書類' | '修繕' | 'タスク'
const TABS: { key: Tab; icon: LucideIcon; accent: AccentKey }[] = [
  { key: '概要',     icon: HomeIcon,      accent: 'blue'    },
  { key: '購入情報', icon: ShoppingBag,   accent: 'violet'  },
  { key: 'リース',   icon: FileText,      accent: 'cyan'    },
  { key: '収益',     icon: JapaneseYen,   accent: 'emerald' },
  { key: '経費',     icon: Receipt,       accent: 'rose'    },
  { key: '分析',     icon: BarChart3,     accent: 'amber'   },
  { key: '書類',     icon: FolderOpen,    accent: 'indigo'  },
  { key: '修繕',     icon: Wrench,        accent: 'slate'   },
  { key: 'タスク',   icon: ClipboardList, accent: 'slate'   },
]

// Enum → JP label maps (mirror PropertyFormPage so detail view matches
// what the user picked from the dropdowns)
const CATEGORY_LABEL: Record<string,string> = {
  KUBUN_MANSION:'区分マンション', ITTO_MANSION:'一棟マンション', KODATE:'戸建',
  TENPO:'店舗', JIMUSHO:'事務所', HOTEL_CONDO:'ホテルコンド', SHAIN_RYO:'社員寮',
}
const STATUS_LABEL: Record<string,string> = {
  HOLDING:'保有中', HAS_VACANCY:'空室あり', SOLD:'売却済', RENOVATING:'改修中',
  PURCHASE_PLANNED:'購入予定', UNDER_REVIEW:'検討中', FOR_SALE:'売却検討中',
}
const STRUCTURE_LABEL: Record<string,string> = {
  RC:'RC造', SRC:'SRC造', WOOD:'木造', STEEL:'鉄骨造', LIGHT_STEEL:'軽量鉄骨', OTHER:'その他',
}
const RIGHTS_LABEL: Record<string,string> = {
  OWNERSHIP:'所有権', SECTIONAL:'区分所有権', LEASEHOLD:'借地権', FIXED_TERM_LEASEHOLD:'定期借地権',
}
const MGMT_LABEL: Record<string,string> = {
  SELF:'自主管理 (Self-management)',
  OUTSOURCED:'管理委託 (Outsourced)',
  HOTEL:'ホテル運営 (Hotel mgmt)',
  SUBLEASE:'サブリース',
}

const fmtPct = (n: number | null | undefined, frac = 2) =>
  n == null ? '—' : `${(n * 100).toFixed(frac)}%`
const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toISOString().slice(0, 10) : '—'

// Temporary in-memory sample rows for tabs that don't yet have a
// backing API (Documents / Repairs / Tasks). Will be replaced once
// /api/repairs etc. exist.
const SAMPLE_DOCS = [
  { id: 'd1', name: '売買契約書.pdf',     category: '売買契約',   size: '2.1 MB', uploadedAt: '2025-08-15' },
  { id: 'd2', name: '登記簿謄本.pdf',     category: '登記関係',   size: '450 KB', uploadedAt: '2025-08-20' },
  { id: 'd3', name: '火災保険証券.pdf',   category: '保険',       size: '320 KB', uploadedAt: '2025-09-01' },
]
const SAMPLE_REPAIRS = [
  { id: 'r1', date: '2025-11-12', category: '設備修理',    description: 'エアコン交換',         cost: 180_000, status: '完了' },
  { id: 'r2', date: '2026-02-04', category: '内装',        description: 'クロス張替え',         cost: 95_000,  status: '完了' },
  { id: 'r3', date: '2026-04-22', category: '緊急対応',    description: '給湯器修理',           cost: 42_000,  status: '進行中' },
]
const SAMPLE_TASKS = [
  { id: 't1', title: '次年度賃料交渉',         dueDate: '2026-07-01', priority: 'high',   done: false },
  { id: 't2', title: '固定資産税の支払い',     dueDate: '2026-05-31', priority: 'high',   done: false },
  { id: 't3', title: '管理会社へ点検依頼',     dueDate: '2026-06-15', priority: 'medium', done: false },
]

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [tab, setTab] = useState<Tab>('概要')
  const [p, setP] = useState<(PropertyListItem & { leases?: LeaseRow[] }) | null>(null)
  const [monthly, setMonthly] = useState<MonthlyFinancialRow[]>([])
  const [y, setY] = useState<YieldDetail | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // One-shot success flash sourced from navigate state. Clears itself
  // after 4 seconds so the banner doesn't linger on next visit.
  const navState = location.state as { created?: boolean; updated?: boolean } | null
  const [flash, setFlash] = useState<'created' | 'updated' | null>(
    navState?.created ? 'created' : navState?.updated ? 'updated' : null,
  )
  useEffect(() => {
    if (!flash) return
    // Drop the state entry so a browser refresh doesn't re-show it
    window.history.replaceState({}, '')
    const t = setTimeout(() => setFlash(null), 4000)
    return () => clearTimeout(t)
  }, [flash])

  useEffect(() => {
    if (!id) return
    api.property(id).then(setP).catch((e) => setErr(String(e)))
    api.yieldForProperty(id).then(setY).catch(() => {})
    api.monthlyFinancials(id, new Date().getFullYear()).then(setMonthly).catch(() => setMonthly([]))
  }, [id])

  async function onDelete() {
    if (!id) return
    if (!window.confirm('この物件を削除します。よろしいですか？\n(論理削除なので後で復元可能です)')) return
    setDeleting(true)
    try {
      await api.deleteProperty(id)
      navigate('/properties')
    } catch (e) {
      setErr(String(e))
      setDeleting(false)
    }
  }

  if (err) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-4 flex items-center gap-2 text-red-700">
          <AlertCircle size={16} /> <p className="text-xs">{err}</p>
        </CardContent>
      </Card>
    )
  }
  if (!p) return <div className="text-sm text-gray-500">読み込み中...</div>

  const ny = isNewYork(p.prefecture, p.country)
  const isUsd = p.localCurrency === 'USD'

  return (
    <div className="space-y-4">
      {flash && (
        <div className={cn(
          'flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-300',
          flash === 'created'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-blue-50 border-blue-200 text-blue-800',
        )}>
          <div className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full',
            flash === 'created' ? 'bg-emerald-500' : 'bg-blue-500',
          )}>
            <span className="text-white text-xs font-bold">✓</span>
          </div>
          <span>
            {flash === 'created' ? '物件を登録しました (Registered successfully)' : '物件を更新しました (Updated successfully)'}
          </span>
          <button onClick={() => setFlash(null)} className="ml-auto text-xs opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Link to="/properties" className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1">
          <ArrowLeft size={12} /> 物件一覧
        </Link>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-gray-900 truncate">{p.name}</h1>
          <p className="text-xs text-gray-500">
            {p.buildingCode} · {p.roomNumber ?? '—'} · {p.prefecture ?? p.country}
            {p.address && ` · ${p.address}`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {ny && <Badge variant="secondary" className="gap-1"><Globe size={10} /> NY · USD</Badge>}
          <Badge variant="success">{p.status}</Badge>
          <Button asChild size="sm" variant="secondary" className="gap-1.5">
            <Link to={`/properties/${p.id}/edit`}><Pencil size={12} /> 編集</Link>
          </Button>
          <Button size="sm" variant="destructive" className="gap-1.5" onClick={onDelete} disabled={deleting}>
            <Trash2 size={12} /> {deleting ? '削除中…' : '削除'}
          </Button>
        </div>
      </div>

      {/* Tabs — each gets its own accent so the active state echoes the
          section card color below, helping the user track which tab they're on. */}
      <div className="border-b border-gray-200 bg-white rounded-t-lg">
        <div className="flex gap-0.5 overflow-x-auto px-1 pt-1">
          {TABS.map(({ key, icon: Icon, accent }) => {
            const active = tab === key
            const a = ACCENTS[accent]
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  'group flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-all whitespace-nowrap rounded-t-md',
                  active
                    ? cn(a.text, a.soft, 'border-current')
                    : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50',
                )}
              >
                <Icon size={13} className={active ? a.text : 'text-gray-400 group-hover:text-gray-600'} />
                {key}
              </button>
            )
          })}
        </div>
      </div>

      {tab === '概要' && (
        <div className="space-y-4">
          {/* — Property Identification — full-width section with tile grid — */}
          <SectionCard
            icon={Building2}
            accent="blue"
            title="物件識別情報 (Property Identification)"
            subtitle="システム上の一意ID・建物名・部屋情報など"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <InfoTile label="物件ID"        value={p.id} mono span={2} />
              <InfoTile label="物件名"        value={p.name} tone="highlight" span={2} />
              <InfoTile label="棟NO"          value={p.buildingCode} />
              <InfoTile label="部屋番号"      value={p.roomNumber ?? '—'} />
              <InfoTile label="物件種別"      value={CATEGORY_LABEL[p.category] ?? p.category} />
              <InfoTile label="ステータス"    value={
                <Badge variant="success">{STATUS_LABEL[p.status] ?? p.status}</Badge>
              } />
            </div>
          </SectionCard>

          {/* — Location — */}
          <SectionCard
            icon={MapPin}
            accent="rose"
            title="所在地 (Location)"
            subtitle="国内・海外物件にも対応"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <InfoTile label="国 (Country)"          value={p.country} />
              <InfoTile label="都道府県 (Prefecture)" value={p.prefecture ?? '—'} />
              <InfoTile label="住所 (Address)"        value={p.address ?? '—'} span={2} />
            </div>
          </SectionCard>

          {/* — Building specs — */}
          <SectionCard
            icon={Ruler}
            accent="amber"
            title="建物仕様 (Building Specifications)"
            subtitle="構造・築年月・面積・権利形態"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <InfoTile label="構造"    value={p.structure ? (STRUCTURE_LABEL[p.structure] ?? p.structure) : '—'} />
              <InfoTile label="築年月"  value={p.constructionDate ? p.constructionDate.slice(0, 7).replace('-', '年') + '月' : '—'} />
              <InfoTile label="権利形態" value={p.rightsType ? (RIGHTS_LABEL[p.rightsType] ?? p.rightsType) : '—'} />
              <InfoTile label="階数"    value={`${p.floors ?? '—'} 階`} />
              <InfoTile label="専有面積" value={p.floorArea ? `${p.floorArea} ㎡` : '—'} />
              <InfoTile label="㎡ → sqft" value={p.floorArea ? `${(p.floorArea * 10.7639).toFixed(0)} sqft` : '—'} tone="muted" />
              <InfoTile label="土地面積" value={p.landArea ? `${p.landArea} ㎡` : '—'} />
              <InfoTile label="総戸数"  value={p.totalUnits ? `${p.totalUnits} 戸` : '—'} />
            </div>
          </SectionCard>

          {/* — Management — */}
          <SectionCard
            icon={Users}
            accent="indigo"
            title="管理情報 (Management)"
            subtitle="管理形態・管理会社・社内担当者"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <InfoTile label="管理形態"   value={p.managementType ? (MGMT_LABEL[p.managementType] ?? p.managementType) : '—'} />
              <InfoTile label="管理会社"   value={p.managementCompany ?? '—'} />
              <InfoTile label="社内担当者" value={p.personInCharge ?? '—'} />
            </div>
          </SectionCard>

          {/* — Money / Currency — */}
          <SectionCard
            icon={JapaneseYen}
            accent="emerald"
            title="金額情報 (Financial Summary)"
            subtitle={isUsd ? 'USD 建て — JPY 換算済み' : 'JPY 建て'}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <InfoTile label="通貨"           value={
                <span className="inline-flex items-center gap-1.5">
                  {p.localCurrency}
                  {isUsd && <Globe size={11} className="text-blue-500" />}
                </span>
              } />
              {isUsd && <InfoTile label="USD/JPY レート" value={`¥${p.exchangeRate.toFixed(2)}`} tone="muted" />}
              {isUsd && p.acquisitionCostLocal != null && (
                <InfoTile label="取得額 (USD)" value={fmtUsd(p.acquisitionCostLocal)} tone="highlight" />
              )}
              <InfoTile label="取得額 (JPY)" value={fmtJpy(p.acquisitionCostJpy)} tone="money" />
              <InfoTile label="簿価 (JPY)"   value={fmtJpy(p.bookValue)} />
            </div>

            {isUsd && p.acquisitionCostLocal != null && (
              <div className="mt-3 bg-gradient-to-r from-blue-50 to-blue-50/30 border border-blue-100 rounded-lg p-3">
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wide mb-1">為替換算 (Auto-calc)</p>
                <p className="text-[12px] text-blue-900 leading-relaxed">
                  NY 物件 (USD 建て) のため自動換算: <span className="font-bold">{fmtUsd(p.acquisitionCostLocal)} × ¥{p.exchangeRate.toFixed(2)} = {fmtJpy(p.acquisitionCostJpy)}</span>
                </p>
              </div>
            )}
            {p.memo && (
              <div className="mt-3 bg-gradient-to-r from-amber-50 to-amber-50/30 border border-amber-100 rounded-lg p-3">
                <p className="text-[10px] text-amber-700 font-bold uppercase tracking-wide mb-1">物件メモ</p>
                <p className="text-[12px] text-amber-900">{p.memo}</p>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === '購入情報' && (() => {
        const purchasePrice = p.purchasePrice
        const expenses      = p.acquisitionExpenses
        const totalAcq      = (purchasePrice ?? 0) + (expenses ?? 0) || p.acquisitionCostJpy

        return (
          <div className="space-y-4">
            {/* Hero — total acquisition cost (the headline number) */}
            <SectionCard
              icon={ShoppingBag}
              accent="violet"
              title="購入金額 (Purchase Pricing)"
              subtitle="購入価格 ＋ 諸費用 ＝ 総取得価格"
            >
              <div className="bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl p-5 mb-3 text-white">
                <p className="text-[11px] uppercase tracking-wider opacity-80 mb-1">総取得価格 (Total Acquisition)</p>
                <p className="text-3xl font-bold tabular-nums leading-none">{fmtJpy(totalAcq)}</p>
                {isUsd && p.acquisitionCostLocal != null && (
                  <p className="text-xs opacity-80 mt-2">= {fmtUsd(p.acquisitionCostLocal)} × ¥{p.exchangeRate.toFixed(2)}</p>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                <InfoTile label="購入価格 (物件本体)" value={purchasePrice != null ? fmtJpy(purchasePrice) : '—'} tone="money" />
                <InfoTile label="諸費用 (仲介・税等)" value={expenses != null ? fmtJpy(expenses) : '—'} tone="money" />
                {isUsd && p.acquisitionCostLocal != null && (
                  <InfoTile label="取得額 (USD)" value={fmtUsd(p.acquisitionCostLocal)} tone="highlight" />
                )}
                {isUsd && (
                  <InfoTile label="USD/JPY レート" value={`¥${p.exchangeRate.toFixed(2)}`} tone="muted" />
                )}
                <InfoTile label="簿価 (Book Value)" value={fmtJpy(p.bookValue)} />
                <InfoTile label="現在評価額" value={p.currentValuation != null ? fmtJpy(p.currentValuation) : '—'} tone="muted" />
              </div>
            </SectionCard>

            {/* Transaction info */}
            <SectionCard
              icon={Handshake}
              accent="cyan"
              title="取引情報 (Transaction Details)"
              subtitle="購入日・売主・仲介会社"
            >
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                <InfoTile label="購入日 (Acquisition Date)"  value={p.acquisitionDate ? p.acquisitionDate.slice(0, 10) : '—'} />
                <InfoTile label="売主 (Seller)"               value={p.sellerName ?? '—'} />
                <InfoTile label="仲介会社 (Brokerage)"         value={p.brokerageCompany ?? '—'} />
              </div>
            </SectionCard>

            {/* Attached docs (Phase 2) */}
            <SectionCard
              icon={FileText}
              accent="indigo"
              title="契約書 / 決済書類 (Attached Documents)"
              subtitle="Phase 2 で S3 連携予定"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="rounded-lg border-2 border-dashed border-gray-200 bg-slate-50 px-4 py-6 text-center">
                  <FileText size={20} className="mx-auto text-gray-300 mb-1.5" />
                  <p className="text-xs font-medium text-gray-500">売買契約書</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">未アップロード</p>
                </div>
                <div className="rounded-lg border-2 border-dashed border-gray-200 bg-slate-50 px-4 py-6 text-center">
                  <FileText size={20} className="mx-auto text-gray-300 mb-1.5" />
                  <p className="text-xs font-medium text-gray-500">Closing Statement</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">未アップロード</p>
                </div>
              </div>
            </SectionCard>

            {/* Memo */}
            {(p.acquisitionMemo || p.memo) && (
              <SectionCard icon={FileText} accent="slate" title="取得時メモ (Notes)">
                <div className="bg-gradient-to-r from-amber-50 to-amber-50/30 border border-amber-100 rounded-lg p-3 text-[12px] text-amber-900 leading-relaxed">
                  {p.acquisitionMemo ?? p.memo}
                </div>
              </SectionCard>
            )}
          </div>
        )
      })()}

      {tab === 'リース' && (() => {
        const leases = p.leases ?? []
        if (leases.length === 0) {
          return (
            <SectionCard icon={FileText} accent="cyan" title="賃貸契約情報 (Rental Contract)">
              <div className="text-center py-10">
                <FileText size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">リース契約はありません</p>
                <p className="text-[11px] text-gray-400 mt-1">物件詳細から契約を追加できます (Phase 2)</p>
              </div>
            </SectionCard>
          )
        }
        return (
          <div className="space-y-4">
            {leases.map((l, idx) => {
              return (
                <SectionCard
                  key={l.id}
                  icon={FileText}
                  accent="cyan"
                  title={`賃貸契約情報 (Rental Contract) — ${idx + 1}件目`}
                  subtitle={`契約ID: ${l.id}`}
                  action={<Badge variant="success">{l.status}</Badge>}
                >
                  {/* Hero — monthly rent (the headline number) */}
                  <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl p-5 mb-3 text-white">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider opacity-80 mb-1">月額賃料 (Monthly Rent)</p>
                        <p className="text-3xl font-bold tabular-nums leading-none">{fmtJpy(l.monthlyRent)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wider opacity-80 mb-1">年間賃料 (Annual)</p>
                        <p className="text-lg font-semibold tabular-nums">{fmtJpy(l.monthlyRent * 12)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Tenant block */}
                  <h3 className="text-[10px] uppercase tracking-wide font-bold text-gray-500 mb-2 mt-1">入居者情報 (Tenant)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-3">
                    <InfoTile label="入居者名"    value={l.tenantName ?? '—'} tone="highlight" span={2} />
                    <InfoTile label="入居者種別"  value={l.tenantType === 'CORPORATE' ? '法人' : '個人'} />
                    <InfoTile label="保証会社"    value={l.guarantorCompany ?? '—'} />
                    <InfoTile label="電話番号"    value={l.tenantPhone ?? '—'} />
                    <InfoTile label="メールアドレス" value={l.tenantEmail ?? '—'} span={3} />
                  </div>

                  {/* Contract period */}
                  <h3 className="text-[10px] uppercase tracking-wide font-bold text-gray-500 mb-2">契約期間 (Contract Period)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-3">
                    <InfoTile label="契約開始日 (賃貸開始日)" value={fmtDate(l.startDate)} />
                    <InfoTile label="契約終了日 (賃貸終了日)" value={fmtDate(l.endDate)} />
                    <InfoTile label="契約ステータス" value={l.status} tone="highlight" />
                    <InfoTile label="期間" value={(() => {
                      const months = Math.round((new Date(l.endDate).getTime() - new Date(l.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30))
                      return `${months} ヶ月`
                    })()} tone="muted" />
                  </div>

                  {/* Money breakdown */}
                  <h3 className="text-[10px] uppercase tracking-wide font-bold text-gray-500 mb-2">金額内訳 (Money Breakdown)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-3">
                    <InfoTile label="月額賃料 (基本賃料)"   value={fmtJpy(l.monthlyRent)} tone="money" />
                    <InfoTile label="共益費・管理費 (入居者負担)" value={fmtJpy(l.commonAreaFee ?? 0)} />
                    <InfoTile label="敷金 (預かり金)"       value={fmtJpy(l.securityDeposit)} />
                    <InfoTile label="礼金 (収入計上)"       value={fmtJpy(l.keyMoney ?? 0)} />
                    <InfoTile label="更新料 (更新時収入)"   value={l.renewalFee != null ? fmtJpy(l.renewalFee) : '—'} />
                    <InfoTile label="管理委託料 (オーナー)" value={fmtJpy(l.managementTrustFee)} tone="muted" />
                  </div>

                  {/* Contract file (Phase 2 placeholder) */}
                  <div className="rounded-lg border-2 border-dashed border-gray-200 bg-slate-50 px-4 py-4 flex items-center gap-3">
                    <FileText size={20} className="text-gray-300 shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-600">契約書 (賃貸借契約書)</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">未アップロード — Phase 2 で S3 連携予定</p>
                    </div>
                  </div>
                </SectionCard>
              )
            })}
          </div>
        )
      })()}

      {tab === '収益' && (
        <SectionCard icon={JapaneseYen} accent="emerald" title={`月次収益 — ${new Date().getFullYear()}年`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] border-b border-gray-100">
                  <th className="text-left  px-3 py-2 font-semibold">年月</th>
                  <th className="text-right px-3 py-2 font-semibold">賃料収入</th>
                  <th className="text-right px-3 py-2 font-semibold">共益費収入</th>
                  <th className="text-right px-3 py-2 font-semibold">その他収入</th>
                  <th className="text-right px-3 py-2 font-semibold">占有日数</th>
                </tr>
              </thead>
              <tbody>
                {monthly.length === 0
                  ? <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-400">月次データがありません</td></tr>
                  : monthly.map((m, i) => (
                    <tr key={m.id} className={cn('border-b border-gray-100 last:border-b-0 hover:bg-emerald-50/30', i % 2 === 1 && 'bg-slate-50/50')}>
                      <td className="px-3 py-2 font-medium text-gray-900">{m.year}年{m.month}月</td>
                      <td className="px-3 py-2 text-right tabular-nums text-emerald-700 font-bold">{fmtJpy(m.rentalIncome)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-400">—</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-400">—</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-600">{m.occupiedDays ?? '—'} / {m.daysInPeriod ?? '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === '経費' && (
        <SectionCard icon={Receipt} accent="rose" title="月次経費">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] border-b border-gray-100">
                  <th className="text-left  px-3 py-2 font-semibold">年月</th>
                  <th className="text-right px-3 py-2 font-semibold">管理費</th>
                  <th className="text-right px-3 py-2 font-semibold">委託料</th>
                  <th className="text-right px-3 py-2 font-semibold">修繕費</th>
                  <th className="text-right px-3 py-2 font-semibold">保険料</th>
                  <th className="text-right px-3 py-2 font-semibold">固定資産税</th>
                  <th className="text-right px-3 py-2 font-semibold">合計</th>
                </tr>
              </thead>
              <tbody>
                {monthly.length === 0
                  ? <tr><td colSpan={7} className="px-3 py-8 text-center text-gray-400">経費データがありません</td></tr>
                  : monthly.map((m, i) => {
                    const total = m.managementFee + m.managementTrustFee + m.repairFee + m.insuranceFee + m.propertyTax + m.cityPlanningTax + m.hoaFee + m.otherExpenses
                    return (
                      <tr key={m.id} className={cn('border-b border-gray-100 last:border-b-0 hover:bg-rose-50/30', i % 2 === 1 && 'bg-slate-50/50')}>
                        <td className="px-3 py-2 font-medium text-gray-900">{m.year}年{m.month}月</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtJpy(m.managementFee)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtJpy(m.managementTrustFee)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtJpy(m.repairFee)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtJpy(m.insuranceFee)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtJpy(m.propertyTax)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-bold text-rose-700">{fmtJpy(total)}</td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === '分析' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <SectionCard icon={TrendingUp} accent="blue" title="利回り (Yield)">
            <Row label="表面利回り" value={fmtPct(y?.grossYield)} highlight />
            <Row label="簿価利回り" value={fmtPct(y?.bookYield)} />
            <Row label="NOI利回り"  value={fmtPct(y?.noiYield)} highlight />
            <Row label="実質利回り" value={fmtPct(y?.realYield)} />
            <Row label="CCR"        value={fmtPct(y?.ccr)} />
          </SectionCard>
          <SectionCard icon={Calculator} accent="emerald" title="年間運営指標">
            <Row label="年間賃料" value={fmtJpy(y?.annualRent)} />
            <Row label="年間NOI"  value={fmtJpy(y?.annualNoi)} highlight />
            <Row label="年間CF"   value={fmtJpy(y?.annualCashFlow)} />
            <Row label="占有率"   value={fmtPct(y?.occupancyRate)} />
          </SectionCard>
        </div>
      )}

      {tab === '書類' && (
        <SectionCard icon={FolderOpen} accent="indigo" title="書類一覧 (※ サンプル — 実装は Phase 2)">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] border-b border-gray-100">
                  <th className="text-left  px-3 py-2 font-semibold">ファイル名</th>
                  <th className="text-left  px-3 py-2 font-semibold">分類</th>
                  <th className="text-right px-3 py-2 font-semibold">サイズ</th>
                  <th className="text-left  px-3 py-2 font-semibold">アップロード日</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_DOCS.map((d, i) => (
                  <tr key={d.id} className={cn('border-b border-gray-100 last:border-b-0 hover:bg-indigo-50/30', i % 2 === 1 && 'bg-slate-50/50')}>
                    <td className="px-3 py-2 flex items-center gap-2 font-medium text-gray-900"><FileText size={11} className="text-indigo-500" /> {d.name}</td>
                    <td className="px-3 py-2"><Badge variant="secondary">{d.category}</Badge></td>
                    <td className="px-3 py-2 text-right tabular-nums text-gray-600">{d.size}</td>
                    <td className="px-3 py-2 text-gray-600">{d.uploadedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === '修繕' && (
        <SectionCard icon={Wrench} accent="amber" title="修繕履歴 (※ サンプル — 実装は Phase 2)">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] border-b border-gray-100">
                  <th className="text-left  px-3 py-2 font-semibold">日付</th>
                  <th className="text-left  px-3 py-2 font-semibold">分類</th>
                  <th className="text-left  px-3 py-2 font-semibold">内容</th>
                  <th className="text-right px-3 py-2 font-semibold">金額</th>
                  <th className="text-left  px-3 py-2 font-semibold">ステータス</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_REPAIRS.map((r, i) => (
                  <tr key={r.id} className={cn('border-b border-gray-100 last:border-b-0 hover:bg-amber-50/30', i % 2 === 1 && 'bg-slate-50/50')}>
                    <td className="px-3 py-2 font-medium text-gray-900">{r.date}</td>
                    <td className="px-3 py-2"><Badge variant="secondary">{r.category}</Badge></td>
                    <td className="px-3 py-2 text-gray-700">{r.description}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-gray-800">{fmtJpy(r.cost)}</td>
                    <td className="px-3 py-2"><Badge variant={r.status === '完了' ? 'success' : 'warning'}>{r.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === 'タスク' && (
        <SectionCard icon={ClipboardList} accent="slate" title="タスク (※ サンプル — 実装は Phase 2)">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] border-b border-gray-100">
                  <th className="text-left px-3 py-2 font-semibold">タイトル</th>
                  <th className="text-left px-3 py-2 font-semibold">期限</th>
                  <th className="text-left px-3 py-2 font-semibold">優先度</th>
                  <th className="text-left px-3 py-2 font-semibold">状態</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TASKS.map((t, i) => (
                  <tr key={t.id} className={cn('border-b border-gray-100 last:border-b-0 hover:bg-slate-50', i % 2 === 1 && 'bg-slate-50/50')}>
                    <td className="px-3 py-2 font-medium text-gray-900">{t.title}</td>
                    <td className="px-3 py-2 text-gray-600">{t.dueDate}</td>
                    <td className="px-3 py-2">
                      <Badge variant={t.priority === 'high' ? 'destructive' : t.priority === 'medium' ? 'warning' : 'secondary'}>
                        {t.priority}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={t.done ? 'success' : 'secondary'}>{t.done ? '完了' : '未完了'}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  )
}

/**
 * Two-column definition row used inside Overview/Purchase blocks.
 * Visually splits 項目 (left, tinted bg) and 内容 (right, white bg) so
 * the user can scan label vs value as separate columns — replaces the
 * old single-line "label .... value" layout that blended together.
 *
 * `highlight` swaps the value cell to a soft blue for emphasis on
 * money/amount rows; `mono` is for IDs.
 */
// Accent palette → matched icon+title bar at the top of each SectionCard.
const ACCENTS = {
  blue:    { bg: 'bg-blue-500',    text: 'text-blue-700',    soft: 'bg-blue-50' },
  rose:    { bg: 'bg-rose-500',    text: 'text-rose-700',    soft: 'bg-rose-50' },
  amber:   { bg: 'bg-amber-500',   text: 'text-amber-700',   soft: 'bg-amber-50' },
  indigo:  { bg: 'bg-indigo-500',  text: 'text-indigo-700',  soft: 'bg-indigo-50' },
  emerald: { bg: 'bg-emerald-500', text: 'text-emerald-700', soft: 'bg-emerald-50' },
  violet:  { bg: 'bg-violet-500',  text: 'text-violet-700',  soft: 'bg-violet-50' },
  cyan:    { bg: 'bg-cyan-500',    text: 'text-cyan-700',    soft: 'bg-cyan-50' },
  slate:   { bg: 'bg-slate-500',   text: 'text-slate-700',   soft: 'bg-slate-50' },
} as const
type AccentKey = keyof typeof ACCENTS

/**
 * Section card — colored gradient header + content body.
 * Used as a full-width vertical block per information area (matches
 * the Property-List card pattern). `bodyPadding=false` lets tables
 * sit edge-to-edge; default padding wraps tile grids.
 */
function SectionCard({
  icon: Icon, accent, title, subtitle, action, className, bodyPadding = true, children,
}: {
  icon: LucideIcon
  accent: AccentKey
  title: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
  bodyPadding?: boolean
  children: React.ReactNode
}) {
  const a = ACCENTS[accent]
  return (
    <Card className={cn('overflow-hidden border-gray-200', className)}>
      <div className={cn('flex items-center gap-3 px-5 py-3 border-b border-gray-100', a.soft)}>
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg shadow-sm', a.bg)}>
          <Icon size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className={cn('text-sm font-bold leading-tight', a.text)}>{title}</h2>
          {subtitle && <p className="text-[10px] text-gray-500 mt-0.5 truncate">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={cn(bodyPadding && 'p-4')}>
        {children}
      </div>
    </Card>
  )
}

/**
 * Field tile — small bordered cell with the label on top and value below.
 * Designed to be packed into a responsive grid so the user can scan many
 * fields at once. Tone tints the value text for emphasis on money rows.
 */
function InfoTile({
  label, value, tone, mono, span = 1,
}: {
  label: string
  value: string | React.ReactNode
  tone?: 'default' | 'money' | 'highlight' | 'muted'
  mono?: boolean
  span?: 1 | 2 | 3 | 4
}) {
  const colSpan: Record<number,string> = {
    1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3', 4: 'md:col-span-4',
  }
  return (
    <div className={cn(
      'rounded-lg border border-gray-100 bg-white px-3 py-2.5 hover:bg-slate-50/60 transition-colors',
      colSpan[span],
    )}>
      <p className="text-[10px] uppercase tracking-wide font-medium text-gray-400 mb-1">{label}</p>
      <div className={cn(
        'text-sm font-semibold truncate',
        tone === 'money'     && 'text-emerald-700 tabular-nums',
        tone === 'highlight' && 'text-blue-700',
        tone === 'muted'     && 'text-gray-500',
        !tone                && 'text-gray-900',
        mono                 && 'font-mono text-[10px] text-gray-500',
      )}>
        {value}
      </div>
    </div>
  )
}

function Row({ label, value, highlight, mono }: {
  label: string; value: string; highlight?: boolean; mono?: boolean
}) {
  return (
    <div className="grid grid-cols-[140px_1fr] text-xs border-b border-gray-100 last:border-b-0">
      <div className="bg-slate-50 text-slate-600 font-medium px-3 py-2 border-r border-gray-100">
        {label}
      </div>
      <div className={cn(
        'px-3 py-2 truncate',
        highlight ? 'bg-blue-50/60 text-blue-900 font-semibold' : 'bg-white text-gray-800',
        mono && 'font-mono text-[10px] text-gray-500',
      )}>
        {value}
      </div>
    </div>
  )
}
