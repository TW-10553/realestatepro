import { useState, useMemo } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { ArrowLeft, Edit2, Save, Trash2, Building2, FileText, Wrench, FolderOpen, X, Home, User, Paperclip, Phone, Mail, ClipboardList, Plus, Calendar, CheckCircle2 } from 'lucide-react'
import * as Tabs from '@radix-ui/react-tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { usePropertyStore } from '@/store/propertyStore'
import { useFinancialStore } from '@/store/financialStore'
import { useLeaseStore } from '@/store/leaseStore'
import { useRepairStore } from '@/store/repairStore'
import { useDocumentStore } from '@/store/documentStore'
import { useVacancyStore } from '@/store/vacancyStore'
import { useTaskStore } from '@/store/taskStore'
import { calcMonthlyNOI, calcMonthlyCF, calcMonthlyTotalIncome, calcMonthlyOpex } from '@/utils/calculators'
import { fmtJPY, fmtPct, fmtDate, fmtCurrency, daysUntil } from '@/utils/formatters'
import {
  Property, PropertyCategory, PropertyStatus, PropertyLocation,
  PropertyStructure, RightsType, ManagementType, CurrencyCode, TaskPriority,
} from '@/types'
import { cn } from '@/utils/cn'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const BLANK: Omit<Property, 'id'> = {
  name: '', roomNumber: '', category: '区分マンション', location: '国内', status: '保有中',
  country: '日本', prefecture: '', address: '', floorArea: 0,
  constructionDate: '', acquisitionDate: '', acquisitionCostJPY: 0,
  localCurrency: 'JPY', exchangeRate: 1, acquisitionCostLocal: 0,
  currentValuation: 0, loanBalance: 0, bookValue: 0, depreciationYearly: 0,
  managementCompany: '', remarks: '',
}

const CATEGORIES: PropertyCategory[] = ['区分マンション','一棟マンション','戸建','店舗','事務所','ホテルコンド','社員寮']
const STATUSES: PropertyStatus[] = ['保有中','空室あり','売却済','改修中','購入予定','検討中']
const STRUCTURES: PropertyStructure[] = ['RC','SRC','木造','鉄骨','軽量鉄骨','その他']
const RIGHTS_TYPES: RightsType[] = ['所有権','区分所有権','借地権','定期借地権']
const MGMT_TYPES: ManagementType[] = ['自主管理','管理委託','ホテル管理','サブリース']

const STATUS_COLOR: Record<PropertyStatus, string> = {
  '保有中':   'success',
  '空室あり':  'warning',
  '売却済':   'secondary',
  '改修中':   'destructive',
  '購入予定':  'outline',
  '検討中':   'outline',
}

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { properties, addProperty, updateProperty, deleteProperty } = usePropertyStore()
  const { getByProperty } = useFinancialStore()
  const { getLeasesByProperty } = useLeaseStore()
  const { getByProperty: getRepairs } = useRepairStore()
  const { getByProperty: getDocs } = useDocumentStore()
  const { getByProperty: getVacancies } = useVacancyStore()
  const { getByProperty: getTasks, addTask, toggleTask, deleteTask } = useTaskStore()

  const isNew = id === 'new'
  const property = isNew ? null : properties.find(p => p.id === id)

  const [editing, setEditing] = useState(isNew)
  const [form, setForm] = useState<Omit<Property, 'id'>>(property ?? BLANK)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!isNew && !property) return <Navigate to="/properties" replace />

  const financials = isNew ? [] : getByProperty(id!)
  const propertyLeases = isNew ? [] : getLeasesByProperty(id!)
  const repairs = isNew ? [] : getRepairs(id!)
  const docs = isNew ? [] : getDocs(id!)
  const vacancies = isNew ? [] : getVacancies(id!)
  const tasks = isNew ? [] : getTasks(id!)

  const trend = useMemo(() => financials.map(f => ({
    label: `${f.month}月`,
    収入: Math.round(calcMonthlyTotalIncome(f) / 10_000),
    NOI: Math.round(calcMonthlyNOI(f) / 10_000),
    CF: Math.round(calcMonthlyCF(f) / 10_000),
  })), [financials])

  const recentFin = financials[financials.length - 1]
  const annualNOI = financials.length
    ? financials.reduce((s, f) => s + calcMonthlyNOI(f), 0) / financials.length * 12
    : 0
  const netYield = (property?.acquisitionCostJPY ?? 0) > 0
    ? (annualNOI / property!.acquisitionCostJPY) * 100
    : 0

  // 一画面要約: aggregate key facts (spec 23. 初期版完成イメージ)
  const summary = useMemo(() => {
    const activeLeases = propertyLeases.filter(l => l.status === '契約中' || l.status === '退去予定')
    const nextExpiry = activeLeases
      .map(l => l.endDate)
      .sort()[0]
    const tenantNames = activeLeases.map(l => l.tenantName)
    const pendingRepairs = repairs.filter(r => r.status === 'planned' || r.status === 'in_progress').length
    const openTasks = tasks.filter(t => !t.completed).length
    return {
      monthlyIncome: recentFin ? calcMonthlyTotalIncome(recentFin) : 0,
      monthlyOpex:   recentFin ? calcMonthlyOpex(recentFin) : 0,
      monthlyCF:     recentFin ? calcMonthlyCF(recentFin) : 0,
      nextExpiry,
      tenantNames,
      activeLeaseCount: activeLeases.length,
      pendingRepairs,
      docsCount: docs.length,
      openTasks,
    }
  }, [propertyLeases, repairs, docs, tasks, recentFin])

  function upd<K extends keyof Omit<Property, 'id'>>(field: K, value: Property[K]) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function handleSave() {
    if (!form.name || !form.acquisitionCostJPY) return alert('物件名と取得総額を入力してください')
    if (isNew) {
      const newId = addProperty(form)
      navigate(`/properties/${newId}`)
    } else {
      updateProperty(id!, form)
      setEditing(false)
    }
  }

  function handleDelete() {
    deleteProperty(id!)
    navigate('/properties')
  }

  const displayProp = editing ? form : property!

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/properties')} className="p-1.5 rounded hover:bg-gray-100 text-gray-500">
          <ArrowLeft size={16} />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-gray-900 truncate">{displayProp.name || '新規物件'}</h2>
          {!isNew && (
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant={STATUS_COLOR[property!.status] as 'success'} className="text-[9px]">{property!.status}</Badge>
              <span className="text-[10px] text-gray-500">{property!.category} · {property!.prefecture}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isNew && !editing && (
            <>
              <Button size="sm" variant="outline" onClick={() => setEditing(true)} className="gap-1">
                <Edit2 size={13} /> 編集
              </Button>
              {!confirmDelete ? (
                <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)}
                  className="gap-1 text-red-600 border-red-200 hover:bg-red-50">
                  <Trash2 size={13} /> 削除
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-red-600">削除しますか？</span>
                  <Button size="sm" onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white h-7 px-2 text-xs">はい</Button>
                  <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)} className="h-7 px-2 text-xs">いいえ</Button>
                </div>
              )}
            </>
          )}
          {editing && (
            <>
              <Button size="sm" onClick={handleSave} className="gap-1">
                <Save size={13} /> {isNew ? '登録する' : '保存'}
              </Button>
              {!isNew && (
                <Button size="sm" variant="outline" onClick={() => { setForm(property!); setEditing(false) }} className="gap-1">
                  <X size={13} /> キャンセル
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* 一画面要約 (spec 23. 初期版完成イメージ) */}
      {!isNew && !editing && property && (
        <Card className="border-blue-100 bg-gradient-to-br from-blue-50/30 to-white">
          <CardContent className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-600 mb-3">一画面要約</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              {/* 取得価格 */}
              <SummaryItem
                label="取得価格"
                value={fmtJPY(property.acquisitionCostJPY)}
                sub={property.acquisitionDate ? fmtDate(property.acquisitionDate) : undefined}
                color="text-slate-800"
              />
              {/* 月次収入 */}
              <SummaryItem
                label="月次収入"
                value={recentFin ? fmtJPY(summary.monthlyIncome) : '—'}
                sub={recentFin ? `${recentFin.year}年${recentFin.month}月実績` : 'データなし'}
                color="text-blue-700"
              />
              {/* 月次支出 */}
              <SummaryItem
                label="月次支出"
                value={recentFin ? fmtJPY(summary.monthlyOpex) : '—'}
                sub={recentFin ? '運営費用合計' : 'データなし'}
                color="text-red-700"
              />
              {/* 月次CF（実際に残るお金） */}
              <SummaryItem
                label="月次CF（実残）"
                value={recentFin ? fmtJPY(summary.monthlyCF) : '—'}
                sub="収入−支出−ローン"
                color={summary.monthlyCF >= 0 ? 'text-violet-700' : 'text-red-600'}
              />
              {/* 実質利回り */}
              <SummaryItem
                label="実質利回り"
                value={financials.length ? fmtPct(netYield) : '—'}
                sub="年間NOI ÷ 取得価格"
                color="text-orange-700"
              />
              {/* 入居者 */}
              <SummaryItem
                label="入居者"
                value={summary.activeLeaseCount > 0 ? `${summary.activeLeaseCount}名` : '空室'}
                sub={summary.tenantNames.length ? summary.tenantNames.slice(0, 2).join('・').slice(0, 18) : '—'}
                color={summary.activeLeaseCount > 0 ? 'text-emerald-700' : 'text-amber-600'}
              />
              {/* 契約満了 */}
              <SummaryItem
                label="次の契約満了"
                value={summary.nextExpiry ? fmtDate(summary.nextExpiry) : '—'}
                sub={summary.nextExpiry ? `あと${daysUntil(summary.nextExpiry)}日` : 'アクティブ契約なし'}
                color={summary.nextExpiry && daysUntil(summary.nextExpiry) <= 90 ? 'text-amber-700' : 'text-gray-700'}
              />
              {/* 修繕 */}
              <SummaryItem
                label="修繕履歴"
                value={`${repairs.length}件`}
                sub={summary.pendingRepairs > 0 ? `対応中 ${summary.pendingRepairs}件` : '対応中なし'}
                color={summary.pendingRepairs > 0 ? 'text-amber-700' : 'text-gray-700'}
              />
              {/* 書類 */}
              <SummaryItem
                label="書類"
                value={`${summary.docsCount}件`}
                sub="ドキュメントタブ"
                color="text-gray-700"
              />
              {/* タスク */}
              <SummaryItem
                label="タスク"
                value={summary.openTasks > 0 ? `${summary.openTasks}件 未完了` : '完了済み'}
                sub={tasks.length > 0 ? `合計 ${tasks.length}件` : '—'}
                color={summary.openTasks > 0 ? 'text-blue-700' : 'text-emerald-700'}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs.Root defaultValue="info" className="w-full">
        <Tabs.List className="flex border-b border-gray-200 gap-0 overflow-x-auto">
          {[
            { value: 'info',      label: '物件概要',   icon: Building2 },
            { value: 'purchase',  label: '購入情報',   icon: FileText },
            { value: 'finance',   label: '収益・財務',  icon: null },
            { value: 'leases',    label: `賃貸契約 (${propertyLeases.length})`, icon: FileText },
            { value: 'vacancies', label: `空室管理 (${vacancies.length})`, icon: Home },
            { value: 'repairs',   label: `修繕履歴 (${repairs.length})`, icon: Wrench },
            { value: 'docs',      label: `ドキュメント (${docs.length})`, icon: FolderOpen },
            { value: 'notes',     label: `メモ・タスク${tasks.length ? ` (${summary.openTasks})` : ''}`, icon: ClipboardList },
          ].filter(t => !isNew || t.value === 'info' || t.value === 'purchase' || t.value === 'finance').map(tab => (
            <Tabs.Trigger key={tab.value} value={tab.value}
              className={cn(
                'px-4 py-2.5 text-xs font-medium border-b-2 border-transparent transition-colors -mb-px whitespace-nowrap',
                'data-[state=active]:border-blue-600 data-[state=active]:text-blue-700',
                'text-gray-500 hover:text-gray-700'
              )}>
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* 物件概要 */}
        <Tabs.Content value="info" className="pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 基本情報 */}
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">基本情報</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Field label="物件名" required editing={editing}
                  value={displayProp.name} onChange={v => upd('name', v)} />
                <Field label="部屋番号" editing={editing}
                  value={displayProp.roomNumber ?? ''} onChange={v => upd('roomNumber', v)} />
                <div className="grid grid-cols-2 gap-3">
                  <SelectField label="物件種別" editing={editing}
                    value={displayProp.category} onChange={v => upd('category', v as PropertyCategory)}
                    options={CATEGORIES} />
                  <SelectField label="稼働状況" editing={editing}
                    value={displayProp.status} onChange={v => upd('status', v as PropertyStatus)}
                    options={STATUSES} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <SelectField label="所在地区分" editing={editing}
                    value={displayProp.location} onChange={v => upd('location', v as PropertyLocation)}
                    options={['国内', '海外']} />
                  <Field label="国・地域" editing={editing}
                    value={displayProp.country} onChange={v => upd('country', v)} />
                </div>
                <Field label="都道府県" editing={editing}
                  value={displayProp.prefecture} onChange={v => upd('prefecture', v)} />
                <Field label="住所" editing={editing}
                  value={displayProp.address} onChange={v => upd('address', v)} />
                {editing ? (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="管理会社" editing={editing}
                      value={displayProp.managementCompany} onChange={v => upd('managementCompany', v)} />
                    <Field label="担当者" editing={editing}
                      value={displayProp.personInCharge ?? ''} onChange={v => upd('personInCharge', v)} />
                  </div>
                ) : (
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-400">管理情報</p>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center shrink-0">
                        <User size={15} className="text-blue-700" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{displayProp.personInCharge || '—'}</p>
                        <p className="text-[10px] text-gray-500">{displayProp.managementCompany || '—'}</p>
                      </div>
                    </div>
                  </div>
                )}
                <TextareaField label="備考" editing={editing}
                  value={displayProp.remarks} onChange={v => upd('remarks', v)} />
              </CardContent>
            </Card>

            {/* 建物情報 */}
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">建物情報</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <SelectField label="構造" editing={editing}
                    value={displayProp.structure ?? ''}
                    onChange={v => upd('structure', v as PropertyStructure)}
                    options={STRUCTURES} />
                  <SelectField label="権利形態" editing={editing}
                    value={displayProp.rightsType ?? ''}
                    onChange={v => upd('rightsType', v as RightsType)}
                    options={RIGHTS_TYPES} />
                </div>
                <SelectField label="管理形態" editing={editing}
                  value={displayProp.managementType ?? ''}
                  onChange={v => upd('managementType', v as ManagementType)}
                  options={MGMT_TYPES} />
                <div className="grid grid-cols-2 gap-3">
                  <NumField label="延床面積 (㎡)" editing={editing}
                    value={displayProp.floorArea} onChange={v => upd('floorArea', v)} />
                  <NumField label="土地面積 (㎡)" editing={editing}
                    value={displayProp.landArea ?? 0} onChange={v => upd('landArea', v)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <NumField label="階数" editing={editing}
                    value={displayProp.floors ?? 0} onChange={v => upd('floors', v)} />
                  <NumField label="総戸数" editing={editing}
                    value={displayProp.totalUnits ?? 0} onChange={v => upd('totalUnits', v)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="建築年月日" editing={editing} type="date"
                    value={displayProp.constructionDate} onChange={v => upd('constructionDate', v)} />
                  <Field label="取得年月日" editing={editing} type="date"
                    value={displayProp.acquisitionDate} onChange={v => upd('acquisitionDate', v)} />
                </div>
                <NumField label="所有戸数" editing={editing}
                  value={displayProp.ownedUnits ?? 0}
                  onChange={v => upd('ownedUnits', v)} />
              </CardContent>
            </Card>
          </div>
        </Tabs.Content>

        {/* 購入情報 */}
        <Tabs.Content value="purchase" className="pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">購入価格内訳</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <NumField label="物件価格（円）" editing={editing}
                  value={displayProp.purchasePrice ?? 0}
                  onChange={v => upd('purchasePrice', v)} />
                <NumField label="諸費用（円）" editing={editing}
                  value={displayProp.acquisitionExpenses ?? 0}
                  onChange={v => upd('acquisitionExpenses', v)} />
                {/* 取得総額 = 物件価格 + 取得費用 */}
                <div className={cn('space-y-0.5', !editing && 'bg-blue-50 border border-blue-100 rounded-md px-2.5 py-2')}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-400">
                    取得総額（円）{editing && <span className="text-gray-400 ml-1 normal-case">※自動計算または手動入力</span>}
                  </p>
                  {editing ? (
                    <Input type="number"
                      value={displayProp.acquisitionCostJPY || ''}
                      onChange={e => upd('acquisitionCostJPY', Number(e.target.value))}
                      className="h-8 text-xs font-semibold text-blue-700 mt-1" />
                  ) : (
                    <p className="text-lg font-bold text-blue-700">
                      {fmtJPY(displayProp.acquisitionCostJPY)}
                    </p>
                  )}
                  {!editing && displayProp.purchasePrice && displayProp.acquisitionExpenses && (
                    <p className="text-[10px] text-gray-400">
                      物件価格 {fmtJPY(displayProp.purchasePrice)} + 諸費用 {fmtJPY(displayProp.acquisitionExpenses)}
                    </p>
                  )}
                </div>
                {/* 現地通貨 */}
                {editing ? (
                  <div className="border border-dashed border-amber-200 bg-amber-50/40 rounded-lg p-3 space-y-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">現地通貨設定</p>
                    <div className="grid grid-cols-2 gap-3">
                      <SelectField label="通貨" editing={editing}
                        value={displayProp.localCurrency}
                        onChange={v => upd('localCurrency', v as CurrencyCode)}
                        options={['JPY','USD','AUD','THB','EUR','SGD']} />
                      <NumField label="為替レート（¥/1単位）" editing={editing}
                        value={displayProp.exchangeRate}
                        onChange={v => upd('exchangeRate', v)} />
                    </div>
                    <NumField label="取得総額（現地通貨）" editing={editing}
                      value={displayProp.acquisitionCostLocal}
                      onChange={v => upd('acquisitionCostLocal', v)} />
                  </div>
                ) : displayProp.localCurrency !== 'JPY' ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">現地通貨換算</p>
                    <p className="text-xl font-bold text-amber-800">
                      {fmtCurrency(displayProp.acquisitionCostLocal, displayProp.localCurrency)}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      為替レート: 1 {displayProp.localCurrency} = ¥{displayProp.exchangeRate.toFixed(2)}
                    </p>
                  </div>
                ) : null}
                <div className="border-t pt-3 space-y-2">
                  <Field label="売主" editing={editing}
                    value={displayProp.sellerName ?? ''} onChange={v => upd('sellerName', v)} />
                  <Field label="仲介会社" editing={editing}
                    value={displayProp.brokerageCompany ?? ''} onChange={v => upd('brokerageCompany', v)} />
                </div>
                <div className="border-t pt-3 space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">書類</p>
                  <FileField label="契約書ファイル" placeholder="売買契約書の添付"
                    value={displayProp.purchaseContractFile ?? ''}
                    onChange={v => upd('purchaseContractFile', v)} editing={editing} />
                  <FileField label="決済書類" placeholder="Closing Statement等の添付"
                    value={displayProp.closingStatementFile ?? ''}
                    onChange={v => upd('closingStatementFile', v)} editing={editing} />
                  <TextareaField label="取得時メモ（特記事項）"
                    value={displayProp.acquisitionMemo ?? ''}
                    onChange={v => upd('acquisitionMemo', v)} editing={editing} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">評価・財務情報</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <NumField label="現在評価額（円）" editing={editing}
                  value={displayProp.currentValuation} onChange={v => upd('currentValuation', v)} />
                <NumField label="ローン残高（円）" editing={editing}
                  value={displayProp.loanBalance} onChange={v => upd('loanBalance', v)} />
                {/* LTV */}
                {!editing && displayProp.currentValuation > 0 && (
                  <div className="space-y-1">
                    <Label>LTV（ローン比率）</Label>
                    <p className="text-xs font-semibold text-orange-700 py-1">
                      {fmtPct((displayProp.loanBalance / displayProp.currentValuation) * 100)}
                    </p>
                  </div>
                )}
                <NumField label="帳簿価額（円）" editing={editing}
                  value={displayProp.bookValue} onChange={v => upd('bookValue', v)} />
                <NumField label="年間減価償却費（円）" editing={editing}
                  value={displayProp.depreciationYearly} onChange={v => upd('depreciationYearly', v)} />
                {/* Unrealized gain */}
                {!editing && displayProp.currentValuation > 0 && displayProp.acquisitionCostJPY > 0 && (
                  <div className="space-y-1">
                    <Label>含み損益</Label>
                    <p className={cn('text-xs font-bold py-1',
                      displayProp.currentValuation >= displayProp.acquisitionCostJPY ? 'text-emerald-700' : 'text-red-600'
                    )}>
                      {fmtJPY(displayProp.currentValuation - displayProp.acquisitionCostJPY)}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </Tabs.Content>

        {/* 収益・財務 */}
        <Tabs.Content value="finance" className="pt-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* KPIs */}
            <div className="space-y-3">
              {recentFin ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <MetricCard label="月次収入" value={fmtJPY(calcMonthlyTotalIncome(recentFin))} color="blue" />
                    <MetricCard label="月次NOI" value={fmtJPY(calcMonthlyNOI(recentFin))} color="green" />
                    <MetricCard label="月次CF" value={fmtJPY(calcMonthlyCF(recentFin))} color="violet" />
                    <MetricCard label="実質利回り" value={fmtPct(netYield)} color="orange" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-gray-50 rounded p-2">
                      <p className="text-[10px] text-gray-400">含み益</p>
                      <p className="text-xs font-bold text-gray-800">{fmtJPY((property?.currentValuation ?? 0) - (property?.acquisitionCostJPY ?? 0))}</p>
                    </div>
                    <div className="bg-gray-50 rounded p-2">
                      <p className="text-[10px] text-gray-400">LTV</p>
                      <p className="text-xs font-bold text-gray-800">
                        {property?.currentValuation ? fmtPct((property.loanBalance / property.currentValuation) * 100) : '—'}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded p-2">
                      <p className="text-[10px] text-gray-400">帳簿価額</p>
                      <p className="text-xs font-bold text-gray-800">{fmtJPY(property?.bookValue ?? 0)}</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex h-32 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
                  <p className="text-xs text-gray-400">財務データを収益管理から入力してください</p>
                </div>
              )}
            </div>

            {/* Recent month breakdown */}
            {recentFin && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs">直近月収支内訳</CardTitle></CardHeader>
                <CardContent className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-blue-700 font-semibold border-b pb-1.5">
                    <span>収入合計</span><span>{fmtJPY(calcMonthlyTotalIncome(recentFin))}</span>
                  </div>
                  {(
                    [
                      ['賃料収入', recentFin.rentalIncome],
                      ['共益費', recentFin.commonAreaFee],
                      ['駐車場', recentFin.parkingIncome],
                      recentFin.keyMoneyIncome ? ['礼金収入', recentFin.keyMoneyIncome] : null,
                      recentFin.renewalFeeIncome ? ['更新料収入', recentFin.renewalFeeIncome] : null,
                      recentFin.otherIncome ? ['その他収入', recentFin.otherIncome] : null,
                    ] as ([string, number] | null)[]
                  ).filter((x): x is [string, number] => x !== null).map(([l, v]) => (
                    <div key={l} className="flex justify-between text-gray-600">
                      <span className="text-gray-400 pl-2">└ {l}</span><span>{fmtJPY(v)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-red-700 font-semibold border-b border-t py-1.5 mt-1">
                    <span>経費合計</span><span>{fmtJPY(calcMonthlyOpex(recentFin))}</span>
                  </div>
                  {(
                    [
                      ['管理費', recentFin.managementFee],
                      ['修繕費', recentFin.repairFee],
                      ['保険料', recentFin.insuranceFee],
                      ['固定資産税', recentFin.propertyTax],
                      recentFin.cityPlanningTax ? ['都市計画税', recentFin.cityPlanningTax] : null,
                      recentFin.hoaFee ? ['管理費（区分）', recentFin.hoaFee] : null,
                      recentFin.waterUtility ? ['水道光熱費', recentFin.waterUtility] : null,
                      recentFin.cleaningFee ? ['清掃費', recentFin.cleaningFee] : null,
                      recentFin.otherExpenses ? ['その他経費', recentFin.otherExpenses] : null,
                    ] as ([string, number] | null)[]
                  ).filter((x): x is [string, number] => x !== null).map(([l, v]) => (
                    <div key={l} className="flex justify-between text-gray-600">
                      <span className="text-gray-400 pl-2">└ {l}</span><span>{fmtJPY(v)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Trend chart */}
          {trend.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">月次推移（万円）</CardTitle></CardHeader>
              <CardContent className="pt-0">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={trend} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}万`} />
                    <Tooltip formatter={(v: number) => [`${v}万円`, '']} contentStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="収入" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="NOI" stroke="#22c55e" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="CF" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </Tabs.Content>

        {/* 賃貸契約 */}
        <Tabs.Content value="leases" className="pt-4">
          <Card>
            <CardContent className="p-0">
              {propertyLeases.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">賃貸借契約がありません</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[700px]">
                    <thead className="bg-slate-800 text-white">
                      <tr>
                        {['テナント名','区画','賃料','敷金','更新料','保証会社','契約期間','状態'].map(h => (
                          <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {propertyLeases.map((l, i) => (
                        <tr key={l.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-3 py-2">
                            <p className="font-medium">{l.tenantName}</p>
                            <p className="text-[10px] text-gray-400">{l.tenantType}</p>
                            {l.tenantPhone && <p className="text-[10px] text-gray-400">{l.tenantPhone}</p>}
                          </td>
                          <td className="px-3 py-2 text-gray-600">{l.unit ?? '—'}</td>
                          <td className="px-3 py-2 font-medium text-blue-700">{fmtJPY(l.monthlyRent)}</td>
                          <td className="px-3 py-2 text-gray-600">{fmtJPY(l.securityDeposit)}</td>
                          <td className="px-3 py-2 text-gray-600">{l.renewalFee ? fmtJPY(l.renewalFee) : '—'}</td>
                          <td className="px-3 py-2 text-gray-600">{l.guarantorCompany ?? '—'}</td>
                          <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                            {fmtDate(l.startDate)}<br />〜 {fmtDate(l.endDate)}
                          </td>
                          <td className="px-3 py-2">
                            <Badge variant={l.status === '契約中' ? 'success' : l.status === '退去予定' ? 'warning' : 'secondary'} className="text-[9px]">
                              {l.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* 空室管理 */}
        <Tabs.Content value="vacancies" className="pt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">空室・募集状況</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {vacancies.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">空室情報がありません</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {vacancies.map(v => {
                    const vacancyDays = Math.floor(
                      (Date.now() - new Date(v.vacancyStartDate).getTime()) / 86_400_000
                    )
                    return (
                      <div key={v.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{v.unit ?? '全体'}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              空室開始日: {fmtDate(v.vacancyStartDate)}
                              {v.expectedEndDate && ` · 退去日または募集開始日: ${fmtDate(v.expectedEndDate)}`}
                            </p>
                          </div>
                          <Badge variant={vacancyDays > 180 ? 'destructive' : vacancyDays > 90 ? 'warning' : 'secondary'}
                            className="text-[9px]">
                            空室日数 {vacancyDays}日
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                          <div>
                            <p className="text-gray-400 mb-0.5">募集賃料</p>
                            <p className="font-semibold text-blue-700">{fmtJPY(v.offeringRent)}/月</p>
                          </div>
                          <div>
                            <p className="text-gray-400 mb-0.5">内見数</p>
                            <p className="font-semibold">{v.previewCount}件</p>
                          </div>
                          <div>
                            <p className="text-gray-400 mb-0.5">申込数</p>
                            <p className="font-semibold">{v.applicationCount}件</p>
                          </div>
                          <div>
                            <p className="text-gray-400 mb-0.5">募集媒体</p>
                            <div className="flex flex-wrap gap-1">
                              {v.recruitingMedia.map(m => (
                                <Badge key={m} variant="outline" className="text-[9px]">{m}</Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                        {v.notes && (
                          <div>
                            <p className="text-[10px] text-gray-400 mb-0.5">募集メモ</p>
                            <p className="text-[11px] text-gray-500 bg-gray-50 rounded p-2">{v.notes}</p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* 修繕履歴 */}
        <Tabs.Content value="repairs" className="pt-4">
          <Card>
            <CardContent className="p-0">
              {repairs.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">修繕履歴がありません</div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-800 text-white">
                    <tr>
                      {['報告日','カテゴリ','内容','業者','費用','状態'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {repairs.map((r, i) => (
                      <tr key={r.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-gray-600">{fmtDate(r.reportedDate)}</td>
                        <td className="px-3 py-2"><Badge variant="secondary" className="text-[9px]">{r.category}</Badge></td>
                        <td className="px-3 py-2 font-medium max-w-[200px] truncate">{r.description}</td>
                        <td className="px-3 py-2 text-gray-600">{r.contractor}</td>
                        <td className="px-3 py-2 text-gray-700">{fmtJPY(r.costActual ?? r.costEstimate)}</td>
                        <td className="px-3 py-2">
                          <Badge variant={r.status === 'completed' ? 'success' : r.status === 'in_progress' ? 'warning' : r.status === 'planned' ? 'secondary' : 'outline'} className="text-[9px]">
                            {r.status === 'completed' ? '完了' : r.status === 'in_progress' ? '進行中' : r.status === 'planned' ? '予定' : 'キャンセル'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* メモ・タスク */}
        <Tabs.Content value="notes" className="pt-4">
          <NotesTasksTab
            property={property!}
            tasks={tasks}
            onUpdateMemo={memo => updateProperty(id!, { memo })}
            onAddTask={(title, description, dueDate, priority) =>
              addTask({ propertyId: id!, title, description, dueDate, priority, completed: false })
            }
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
          />
        </Tabs.Content>

        {/* ドキュメント */}
        <Tabs.Content value="docs" className="pt-4">
          <Card>
            <CardContent className="p-0">
              {docs.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">ドキュメントがありません</div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-800 text-white">
                    <tr>
                      {['ファイル名','カテゴリ','サイズ','アップロード日','アップロード者'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {docs.map((d, i) => (
                      <tr key={d.id} className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50', 'hover:bg-blue-50 cursor-pointer')}>
                        <td className="px-3 py-2 font-medium text-blue-700">{d.name}</td>
                        <td className="px-3 py-2"><Badge variant="outline" className="text-[9px]">{d.category}</Badge></td>
                        <td className="px-3 py-2 text-gray-500">{d.fileSize}</td>
                        <td className="px-3 py-2 text-gray-500">{fmtDate(d.uploadDate)}</td>
                        <td className="px-3 py-2 text-gray-500">{d.uploadedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}

// Form field helpers
function Field({ label, value, onChange, editing, required, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void
  editing: boolean; required?: boolean; type?: string
}) {
  return (
    <div className={cn('space-y-0.5', !editing && 'bg-slate-50 rounded-md px-2.5 py-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </p>
      {editing
        ? <Input type={type} value={value} onChange={e => onChange(e.target.value)} className="h-8 text-xs mt-1" />
        : <p className="text-sm font-semibold text-gray-900">{value || <span className="text-gray-300 font-normal">—</span>}</p>
      }
    </div>
  )
}

function NumField({ label, value, onChange, editing, required }: {
  label: string; value: number; onChange: (v: number) => void
  editing: boolean; required?: boolean
}) {
  return (
    <div className={cn('space-y-0.5', !editing && 'bg-slate-50 rounded-md px-2.5 py-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </p>
      {editing
        ? <Input type="number" value={value || ''} onChange={e => onChange(Number(e.target.value))} className="h-8 text-xs mt-1" />
        : <p className="text-sm font-semibold text-gray-900">{value ? value.toLocaleString('ja-JP') : <span className="text-gray-300 font-normal">—</span>}</p>
      }
    </div>
  )
}

function SelectField({ label, value, onChange, options, editing }: {
  label: string; value: string; onChange: (v: string) => void
  options: string[]; editing: boolean
}) {
  return (
    <div className={cn('space-y-0.5', !editing && 'bg-slate-50 rounded-md px-2.5 py-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      {editing ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            {options.map(o => <SelectItem key={o} value={o} className="text-xs">{o}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : (
        <p className="text-sm font-semibold text-gray-900">{value || <span className="text-gray-300 font-normal">—</span>}</p>
      )}
    </div>
  )
}

function TextareaField({ label, value, onChange, editing }: {
  label: string; value: string; onChange: (v: string) => void; editing: boolean
}) {
  return (
    <div className={cn('space-y-0.5', !editing && 'bg-slate-50 rounded-md px-2.5 py-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      {editing
        ? <Textarea value={value} onChange={e => onChange(e.target.value)} className="text-xs h-16 mt-1" />
        : <p className="text-sm text-gray-800 leading-relaxed">{value || <span className="text-gray-300">—</span>}</p>
      }
    </div>
  )
}

function FileField({ label, placeholder, value, onChange, editing }: {
  label: string; placeholder?: string; value: string; onChange: (v: string) => void; editing: boolean
}) {
  return (
    <div className={cn('space-y-0.5', !editing && 'bg-slate-50 rounded-md px-2.5 py-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      {editing ? (
        <div className="flex items-center gap-2 mt-1">
          <label className="flex items-center gap-1.5 px-2 py-1 text-xs border border-gray-200 rounded cursor-pointer hover:bg-gray-50 select-none">
            <Paperclip size={11} className="text-gray-400" />
            <span className="max-w-[200px] truncate">{value || (placeholder ?? 'ファイルを選択')}</span>
            <input type="file" className="hidden"
              onChange={e => e.target.files?.[0] && onChange(e.target.files[0].name)} />
          </label>
          {value && (
            <button onClick={() => onChange('')} className="text-[10px] text-red-400 hover:text-red-600">✕</button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 mt-0.5">
          {value
            ? <><Paperclip size={11} className="text-gray-400" /><p className="text-sm font-semibold text-gray-900">{value}</p></>
            : <span className="text-sm text-gray-300 font-normal">—</span>}
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'text-blue-700', green: 'text-emerald-700', violet: 'text-violet-700', orange: 'text-orange-700',
  }
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <p className="text-[10px] text-gray-400 mb-1">{label}</p>
      <p className={cn('text-sm font-bold', colorMap[color])}>{value}</p>
    </div>
  )
}

function SummaryItem({ label, value, sub, color }: {
  label: string; value: string; sub?: string; color: string
}) {
  return (
    <div className="bg-white rounded-md border border-gray-100 px-3 py-2.5">
      <p className="text-[10px] text-gray-400 mb-0.5">{label}</p>
      <p className={cn('text-sm font-bold leading-tight', color)}>{value}</p>
      {sub && <p className="text-[10px] text-gray-400 mt-0.5 truncate">{sub}</p>}
    </div>
  )
}

/* ---------- メモ・タスクタブ ---------- */
function NotesTasksTab({
  property, tasks, onUpdateMemo, onAddTask, onToggleTask, onDeleteTask,
}: {
  property: Property
  tasks: import('@/types').PropertyTask[]
  onUpdateMemo: (memo: string) => void
  onAddTask: (title: string, description: string | undefined, dueDate: string | undefined, priority: TaskPriority) => void
  onToggleTask: (id: string) => void
  onDeleteTask: (id: string) => void
}) {
  const [memoDraft, setMemoDraft] = useState(property.memo ?? '')
  const [memoDirty, setMemoDirty] = useState(false)

  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newDueDate, setNewDueDate] = useState('')
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium')
  const [showForm, setShowForm] = useState(false)

  function saveMemo() {
    onUpdateMemo(memoDraft)
    setMemoDirty(false)
  }

  function submitTask() {
    if (!newTitle.trim()) return
    onAddTask(newTitle.trim(), newDescription.trim() || undefined, newDueDate || undefined, newPriority)
    setNewTitle(''); setNewDescription(''); setNewDueDate(''); setNewPriority('medium')
    setShowForm(false)
  }

  const priorityColor: Record<TaskPriority, string> = {
    high:   'bg-red-50 text-red-700 border-red-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    low:    'bg-gray-50 text-gray-600 border-gray-200',
  }
  const priorityLabel: Record<TaskPriority, string> = { high: '高', medium: '中', low: '低' }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* メモ */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm">メモ</CardTitle>
          {memoDirty && (
            <Button size="sm" onClick={saveMemo} className="h-7 text-xs gap-1">
              <Save size={12} /> 保存
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Textarea
            value={memoDraft}
            onChange={e => { setMemoDraft(e.target.value); setMemoDirty(true) }}
            placeholder="運用上の覚書、申し送り、購入時の経緯、テナント対応履歴など自由に記入..."
            className="text-xs min-h-[280px] resize-y"
          />
          {!memoDirty && memoDraft && (
            <p className="text-[10px] text-gray-400 mt-1.5">保存済み — 編集すると保存ボタンが表示されます</p>
          )}
          {!memoDraft && (
            <p className="text-[10px] text-gray-400 mt-1.5">メモはまだ空です</p>
          )}
        </CardContent>
      </Card>

      {/* タスク */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm">タスク ({tasks.filter(t => !t.completed).length} 件 未完了)</CardTitle>
          <Button size="sm" onClick={() => setShowForm(s => !s)} className="h-7 text-xs gap-1">
            <Plus size={12} /> 新規
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {showForm && (
            <div className="bg-blue-50 border border-blue-100 rounded p-2.5 space-y-2">
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="タスク名 *"
                className="h-8 text-xs" />
              <Textarea
                value={newDescription}
                onChange={e => setNewDescription(e.target.value)}
                placeholder="詳細（任意）"
                className="text-xs min-h-[48px] resize-none" />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={newDueDate}
                  onChange={e => setNewDueDate(e.target.value)}
                  className="h-8 text-xs" />
                <Select value={newPriority} onValueChange={v => setNewPriority(v as TaskPriority)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high"   className="text-xs">優先度: 高</SelectItem>
                    <SelectItem value="medium" className="text-xs">優先度: 中</SelectItem>
                    <SelectItem value="low"    className="text-xs">優先度: 低</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="outline" onClick={() => setShowForm(false)} className="h-7 text-xs">キャンセル</Button>
                <Button size="sm" onClick={submitTask} disabled={!newTitle.trim()} className="h-7 text-xs">追加</Button>
              </div>
            </div>
          )}

          {tasks.length === 0 && !showForm && (
            <div className="text-center py-6 text-xs text-gray-400">
              タスクがありません
            </div>
          )}

          {tasks.map(t => {
            const days = t.dueDate ? daysUntil(t.dueDate) : null
            return (
              <div
                key={t.id}
                className={cn(
                  'flex items-start gap-2.5 p-2.5 rounded-md border transition-colors',
                  t.completed ? 'bg-gray-50 border-gray-100 opacity-60' : 'bg-white border-gray-200 hover:border-blue-200'
                )}>
                <button
                  onClick={() => onToggleTask(t.id)}
                  className={cn(
                    'shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center mt-0.5 transition-colors',
                    t.completed ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300 hover:border-emerald-400'
                  )}>
                  {t.completed && <CheckCircle2 size={11} className="text-white" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2">
                    <p className={cn('text-xs font-medium flex-1', t.completed && 'line-through text-gray-400')}>
                      {t.title}
                    </p>
                    <Badge className={cn('text-[9px] shrink-0', priorityColor[t.priority])} variant="outline">
                      {priorityLabel[t.priority]}
                    </Badge>
                  </div>
                  {t.description && (
                    <p className="text-[11px] text-gray-500 mt-0.5">{t.description}</p>
                  )}
                  {t.dueDate && (
                    <div className="flex items-center gap-1 mt-1">
                      <Calendar size={9} className="text-gray-400" />
                      <span className={cn(
                        'text-[10px]',
                        t.completed ? 'text-gray-400'
                        : days !== null && days < 0 ? 'text-red-600 font-semibold'
                        : days !== null && days <= 7 ? 'text-amber-600 font-medium'
                        : 'text-gray-500'
                      )}>
                        期限 {fmtDate(t.dueDate)}
                        {!t.completed && days !== null && (
                          <span className="ml-1">
                            {days < 0 ? `(${Math.abs(days)}日経過)` : days === 0 ? '(本日)' : `(あと${days}日)`}
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => onDeleteTask(t.id)}
                  className="shrink-0 p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="削除">
                  <Trash2 size={11} />
                </button>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
