import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'

// Inline zod ↔ react-hook-form resolver. Avoids pulling in
// @hookform/resolvers since the corporate npm proxy blocks new installs.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function zodResolver(schema: z.ZodType): Resolver<any> {
  return async (values) => {
    const r = schema.safeParse(values)
    if (r.success) return { values: r.data, errors: {} }
    const errors: Record<string, { type: string; message: string }> = {}
    for (const issue of r.error.issues) {
      const key = issue.path.join('.') || '_'
      if (!errors[key]) errors[key] = { type: issue.code, message: issue.message }
    }
    return { values: {}, errors: errors as never }
  }
}
import {
  ArrowLeft, Save, AlertCircle,
  Building2, ShoppingBag, FileText, TrendingUp, FolderOpen,
  Eye, MapPin,
  type LucideIcon,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, type PropertyCreatePayload, type LeaseCreatePayload, type MonthlyFinancialPayload } from '@/lib/api'
import { cn } from '@/utils/cn'
import { fmtJpy, fmtUsd } from '@/utils/currency'
import { COUNTRIES } from '@/utils/countries'

// Order + label set fixed by product spec (6 categories, no 社員寮 in
// the dropdown). The Prisma enum still includes SHAIN_RYO for legacy
// data — we just hide it from the picker.
const CATEGORIES = ['KUBUN_MANSION','ITTO_MANSION','KODATE','TENPO','JIMUSHO','HOTEL_CONDO'] as const
const CATEGORY_LABEL: Record<string,string> = {
  KUBUN_MANSION:'区分マンション (Category condominiums)',
  ITTO_MANSION: '一棟マンション (Single building condominiums)',
  KODATE:       '戸建 (Detached house)',
  TENPO:        '店舗 (Stores)',
  JIMUSHO:      '事務所 (Offices)',
  HOTEL_CONDO:  'ホテルコンド (Hotel condominiums)',
  SHAIN_RYO:    '社員寮 (legacy)',
}
const STATUSES = ['HOLDING','HAS_VACANCY','SOLD','RENOVATING','PURCHASE_PLANNED','UNDER_REVIEW','FOR_SALE'] as const
const STATUS_LABEL: Record<string,string> = {
  HOLDING:'保有中', HAS_VACANCY:'空室あり', SOLD:'売却済', RENOVATING:'改修中',
  PURCHASE_PLANNED:'購入予定', UNDER_REVIEW:'検討中', FOR_SALE:'売却検討中',
}
const CURRENCIES = ['JPY','USD','AUD','THB','EUR','SGD'] as const

const STRUCTURES = ['RC','SRC','WOOD','STEEL','LIGHT_STEEL','OTHER'] as const
const STRUCTURE_LABEL: Record<string,string> = {
  RC:'RC造', SRC:'SRC造', WOOD:'木造', STEEL:'鉄骨造', LIGHT_STEEL:'軽量鉄骨', OTHER:'その他',
}
const RIGHTS = ['OWNERSHIP','SECTIONAL','LEASEHOLD','FIXED_TERM_LEASEHOLD'] as const
const RIGHTS_LABEL: Record<string,string> = {
  OWNERSHIP:'所有権', SECTIONAL:'区分所有権', LEASEHOLD:'借地権', FIXED_TERM_LEASEHOLD:'定期借地権',
}
// Management form per spec: only 3 options. SUBLEASE remains in the
// Prisma enum for any future use but is not selectable here.
const MGMT_TYPES = ['SELF','OUTSOURCED','HOTEL'] as const
const MGMT_LABEL: Record<string,string> = {
  SELF:       '自主管理 (Self-management)',
  OUTSOURCED: '管理委託 (Outsourced to mgmt company)',
  HOTEL:      'ホテル運営 (Hotel management)',
  SUBLEASE:   'サブリース (legacy)',
}

/**
 * Property registration / edit form. The same component handles both
 * create (POST /api/properties) and edit (PATCH /api/properties/:id);
 * the route param `:id` decides which.
 *
 * Currency rule: if location=OVERSEAS and currency=USD (typically NY),
 * the user enters the local-currency cost and exchange rate; we derive
 * the JPY equivalent and submit that as acquisitionCostJpy. Domestic
 * properties enter the JPY figure directly.
 */
// Top-level form tabs — registration spans many fields, grouping them
// into a horizontal nav bar keeps each step scannable and short.
type FormTab = 'property' | 'purchase' | 'lease' | 'finance' | 'docs'
const FORM_TABS: { key: FormTab; jp: string; en: string; icon: LucideIcon; accent: string; soft: string; text: string }[] = [
  { key: 'property', jp: '物件情報',    en: 'Property Information',  icon: Building2,   accent: 'bg-blue-500',    soft: 'bg-blue-50',    text: 'text-blue-700' },
  { key: 'purchase', jp: '購入情報',    en: 'Purchase Information',  icon: ShoppingBag, accent: 'bg-violet-500',  soft: 'bg-violet-50',  text: 'text-violet-700' },
  { key: 'lease',    jp: '賃貸契約',    en: 'Rental Contract',        icon: FileText,    accent: 'bg-cyan-500',    soft: 'bg-cyan-50',    text: 'text-cyan-700' },
  { key: 'finance',  jp: '収益・経費',   en: 'Revenue & Expenses',     icon: TrendingUp,  accent: 'bg-emerald-500', soft: 'bg-emerald-50', text: 'text-emerald-700' },
  { key: 'docs',     jp: '書類・修繕',   en: 'Documents & Repair',     icon: FolderOpen,  accent: 'bg-indigo-500',  soft: 'bg-indigo-50',  text: 'text-indigo-700' },
]

// Lease status options for the inline initial-lease section.
const LEASE_STATUSES = ['ACTIVE','APPLIED','NEGOTIATING','CONFIRMED','CORPORATE_HOUSING','VACANT'] as const
const LEASE_STATUS_LABEL: Record<string,string> = {
  ACTIVE:'契約中', APPLIED:'申込有', NEGOTIATING:'交渉中', CONFIRMED:'確定',
  CORPORATE_HOUSING:'社宅', VACANT:'空室',
}

const schema = z.object({
  // Identification
  buildingCode:         z.string().min(1, '棟NOは必須'),
  roomNumber:           z.string().optional().or(z.literal('')),
  name:                 z.string().min(1, '物件名は必須'),

  // Classification — all have defaults set in useForm, so they never
  // need to error on initial render. JP messages used if user clears them.
  category:             z.enum(CATEGORIES, { errorMap: () => ({ message: '物件種別を選択してください' }) }),
  location:             z.enum(['DOMESTIC','OVERSEAS'], { errorMap: () => ({ message: '所在区分を選択してください' }) }),
  status:               z.enum(STATUSES, { errorMap: () => ({ message: 'ステータスを選択してください' }) }).default('HOLDING'),

  // Address
  country:              z.string().default('日本'),
  prefecture:           z.string().optional().or(z.literal('')),
  address:              z.string().optional().or(z.literal('')),

  // Physical
  structure:            z.enum(STRUCTURES).optional(),
  constructionDate:     z.string().optional().or(z.literal('')),
  floorArea:            z.coerce.number().nonnegative().optional(),
  landArea:             z.coerce.number().nonnegative().optional(),
  totalUnits:           z.coerce.number().int().nonnegative().optional(),
  floors:               z.coerce.number().int().nonnegative().optional(),
  rightsType:           z.enum(RIGHTS).optional(),

  // Management
  managementType:       z.enum(MGMT_TYPES).optional(),
  managementCompany:    z.string().optional().or(z.literal('')),
  personInCharge:       z.string().optional().or(z.literal('')),

  // Purchase information
  acquisitionDate:      z.string().optional().or(z.literal('')),
  sellerName:           z.string().optional().or(z.literal('')),
  brokerageCompany:     z.string().optional().or(z.literal('')),
  purchasePrice:        z.coerce.number().nonnegative().optional(),
  acquisitionExpenses:  z.coerce.number().nonnegative().optional(),
  acquisitionMemo:      z.string().optional().or(z.literal('')),

  // Money
  localCurrency:        z.enum(CURRENCIES).default('JPY'),
  exchangeRate:         z.coerce.number().positive().default(1),
  acquisitionCostLocal: z.coerce.number().nonnegative(),
  bookValue:            z.coerce.number().nonnegative().optional(),
  annualPropertyTax:    z.coerce.number().nonnegative().optional(),
  managementFeeMonthly: z.coerce.number().nonnegative().optional(),
  memo:                 z.string().optional().or(z.literal('')),

  // — Optional: initial lease created alongside the property (賃貸契約情報) —
  includeLease:            z.boolean().default(false),
  leaseTenantName:         z.string().optional().or(z.literal('')),
  leaseTenantType:         z.enum(['INDIVIDUAL','CORPORATE']).default('INDIVIDUAL'),
  leaseStart:              z.string().optional().or(z.literal('')),
  leaseEnd:                z.string().optional().or(z.literal('')),
  leaseMonthlyRent:        z.coerce.number().nonnegative().optional(),
  leaseCommonAreaFee:      z.coerce.number().nonnegative().optional(),  // 共益費・管理費
  leaseSecurityDeposit:    z.coerce.number().nonnegative().optional(),  // 敷金
  leaseKeyMoney:           z.coerce.number().nonnegative().optional(),  // 礼金
  leaseRenewalFee:         z.coerce.number().nonnegative().optional(),  // 更新料
  leaseManagementTrustFee: z.coerce.number().nonnegative().optional(),  // 管理委託料
  leaseGuarantorCompany:   z.string().optional().or(z.literal('')),     // 保証会社
  leaseTenantPhone:        z.string().optional().or(z.literal('')),
  leaseTenantEmail:        z.string().email('正しいメールアドレスを入力してください').optional().or(z.literal('')),
  leaseStatus:             z.enum(LEASE_STATUSES).default('ACTIVE'),
  leaseNotes:              z.string().optional().or(z.literal('')),

  // — Optional: first-month financial snapshot —
  includeFinancial:     z.boolean().default(false),
  finYear:              z.coerce.number().int().gte(2000).lte(2100).optional(),
  finMonth:             z.coerce.number().int().gte(1).lte(12).optional(),
  finRentalIncome:      z.coerce.number().nonnegative().optional(),
  finManagementFee:     z.coerce.number().nonnegative().optional(),
  finManagementTrustFee:z.coerce.number().nonnegative().optional(),
  finRepairFee:         z.coerce.number().nonnegative().optional(),
  finInsuranceFee:      z.coerce.number().nonnegative().optional(),
  finPropertyTax:       z.coerce.number().nonnegative().optional(),
  finHoaFee:            z.coerce.number().nonnegative().optional(),
  finOtherExpenses:     z.coerce.number().nonnegative().optional(),
  finOccupiedDays:      z.coerce.number().int().nonnegative().max(31).optional(),
  finDaysInPeriod:      z.coerce.number().int().positive().max(31).optional(),
})
type FormValues = z.infer<typeof schema>

export default function PropertyFormPage() {
  const { id } = useParams<{ id: string }>()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [activeTab, setActiveTab] = useState<FormTab>('property')
  const now = new Date()
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    // Validate on first submit, then re-validate per field as the user
    // edits. This means Classification dropdowns (which have defaults)
    // never show red on initial render and clear immediately on change.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      buildingCode: '', roomNumber: '', name: '',
      category: 'KUBUN_MANSION', location: 'DOMESTIC', status: 'HOLDING',
      country: '日本', prefecture: '', address: '',
      localCurrency: 'JPY', exchangeRate: 1, acquisitionCostLocal: 0,
      includeLease: false, leaseTenantType: 'INDIVIDUAL', leaseStatus: 'ACTIVE',
      includeFinancial: false,
      finYear:  now.getFullYear(),
      finMonth: now.getMonth() + 1,
      finDaysInPeriod: 31,
      finOccupiedDays: 31,
    },
  })

  useEffect(() => {
    if (!id) return
    api.property(id).then((p) => {
      reset({
        buildingCode:         p.buildingCode,
        roomNumber:           p.roomNumber ?? '',
        name:                 p.name,
        category:             p.category as FormValues['category'],
        location:             p.location as FormValues['location'],
        status:               p.status as FormValues['status'],
        country:              p.country,
        prefecture:           p.prefecture ?? '',
        address:              p.address ?? '',
        structure:            (p.structure ?? undefined) as FormValues['structure'],
        constructionDate:     p.constructionDate ? p.constructionDate.slice(0, 10) : '',
        floorArea:            p.floorArea ?? undefined,
        landArea:             p.landArea ?? undefined,
        totalUnits:           p.totalUnits ?? undefined,
        floors:               p.floors ?? undefined,
        rightsType:           (p.rightsType ?? undefined) as FormValues['rightsType'],
        managementType:       (p.managementType ?? undefined) as FormValues['managementType'],
        managementCompany:    p.managementCompany ?? '',
        personInCharge:       p.personInCharge ?? '',
        // Purchase info — typed as `any` extras on PropertyListItem in
        // the API JSON; cast through unknown to read them safely.
        acquisitionDate:      ((p as unknown as { acquisitionDate?: string | null }).acquisitionDate ?? '').slice(0, 10),
        sellerName:           (p as unknown as { sellerName?: string | null }).sellerName ?? '',
        brokerageCompany:     (p as unknown as { brokerageCompany?: string | null }).brokerageCompany ?? '',
        purchasePrice:        (p as unknown as { purchasePrice?: number | null }).purchasePrice ?? undefined,
        acquisitionExpenses:  (p as unknown as { acquisitionExpenses?: number | null }).acquisitionExpenses ?? undefined,
        acquisitionMemo:      (p as unknown as { acquisitionMemo?: string | null }).acquisitionMemo ?? '',
        localCurrency:        (p.localCurrency ?? 'JPY') as FormValues['localCurrency'],
        exchangeRate:         p.exchangeRate ?? 1,
        acquisitionCostLocal: p.acquisitionCostLocal ?? p.acquisitionCostJpy,
        bookValue:            p.bookValue ?? undefined,
        memo:                 p.memo ?? '',
      })
    }).catch((e) => setErr(String(e)))
  }, [id, reset])

  const watched = watch()
  const localCurrency = watched.localCurrency
  const exchangeRate  = watched.exchangeRate
  const acquisitionCostLocal = watched.acquisitionCostLocal
  const purchasePrice = watched.purchasePrice
  const acquisitionExpenses = watched.acquisitionExpenses
  const isUsd = localCurrency === 'USD'
  const acquisitionCostJpy = Math.round((Number(acquisitionCostLocal) || 0) * (Number(exchangeRate) || 1))
  // 総取得価格 = 購入価格 + 諸費用 (per spec, derived field, never user-edited)
  const totalAcquisitionPrice = (Number(purchasePrice) || 0) + (Number(acquisitionExpenses) || 0)

  async function onSubmit(values: FormValues) {
    setSaving(true)
    setErr(null)
    const payload: PropertyCreatePayload = {
      buildingCode:         values.buildingCode,
      roomNumber:           values.roomNumber || null,
      name:                 values.name,
      category:             values.category,
      location:             values.location,
      status:               values.status,
      country:              values.country,
      prefecture:           values.prefecture || null,
      address:              values.address || null,
      structure:            values.structure || null,
      constructionDate:     values.constructionDate || null,
      floorArea:            values.floorArea ?? null,
      landArea:             values.landArea ?? null,
      totalUnits:           values.totalUnits ?? null,
      floors:               values.floors ?? null,
      rightsType:           values.rightsType || null,
      managementType:       values.managementType || null,
      managementCompany:    values.managementCompany || null,
      personInCharge:       values.personInCharge || null,
      acquisitionDate:      values.acquisitionDate || null,
      sellerName:           values.sellerName || null,
      brokerageCompany:     values.brokerageCompany || null,
      purchasePrice:        values.purchasePrice ?? null,
      acquisitionExpenses:  values.acquisitionExpenses ?? null,
      acquisitionMemo:      values.acquisitionMemo || null,
      localCurrency:        values.localCurrency,
      exchangeRate:         values.exchangeRate,
      acquisitionCostLocal: isUsd ? values.acquisitionCostLocal : null,
      acquisitionCostJpy:   acquisitionCostJpy,
      bookValue:            values.bookValue ?? null,
      annualPropertyTax:    values.annualPropertyTax ?? null,
      managementFeeMonthly: values.managementFeeMonthly ?? null,
      memo:                 values.memo || null,
    }
    try {
      const saved = editing
        ? await api.updateProperty(id!, payload)
        : await api.createProperty(payload)

      // On create, optionally chain the initial lease + first-month
      // financial. Skipped on edit (those have their own pages eventually).
      if (!editing) {
        // Auto-detect: create initial lease if the user filled in the
        // three minimum fields. No opt-in checkbox needed.
        if (values.leaseStart && values.leaseEnd && values.leaseMonthlyRent) {
          const leasePayload: LeaseCreatePayload = {
            propertyId:         saved.id,
            tenantName:         values.leaseTenantName || null,
            tenantType:         values.leaseTenantType,
            startDate:          values.leaseStart,
            endDate:            values.leaseEnd,
            monthlyRent:        values.leaseMonthlyRent,
            commonAreaFee:      values.leaseCommonAreaFee ?? 0,
            securityDeposit:    values.leaseSecurityDeposit ?? 0,
            keyMoney:           values.leaseKeyMoney ?? 0,
            renewalFee:         values.leaseRenewalFee ?? null,
            managementTrustFee: values.leaseManagementTrustFee ?? 0,
            guarantorCompany:   values.leaseGuarantorCompany || null,
            tenantPhone:        values.leaseTenantPhone || null,
            tenantEmail:        values.leaseTenantEmail || null,
            status:             values.leaseStatus,
            notes:              values.leaseNotes || null,
          }
          await api.createLease(leasePayload).catch((e) => {
            // Property already created — surface the lease failure but
            // don't block navigation to the new property page.
            console.error('Lease create failed:', e)
          })
        }

        // Auto-detect: create monthly-financial if year/month set AND at
        // least one amount is non-zero.
        const anyFin = [
          values.finRentalIncome, values.finManagementFee, values.finManagementTrustFee,
          values.finRepairFee, values.finInsuranceFee, values.finPropertyTax,
          values.finHoaFee, values.finOtherExpenses,
        ].some((n) => Number(n) > 0)
        if (values.finYear && values.finMonth && anyFin) {
          const finPayload: MonthlyFinancialPayload = {
            propertyId:         saved.id,
            year:               values.finYear,
            month:              values.finMonth,
            rentalIncome:       values.finRentalIncome ?? 0,
            managementFee:      values.finManagementFee ?? 0,
            managementTrustFee: values.finManagementTrustFee ?? 0,
            repairFee:          values.finRepairFee ?? 0,
            insuranceFee:       values.finInsuranceFee ?? 0,
            propertyTax:        values.finPropertyTax ?? 0,
            hoaFee:             values.finHoaFee ?? 0,
            otherExpenses:      values.finOtherExpenses ?? 0,
            daysInPeriod:       values.finDaysInPeriod ?? null,
            occupiedDays:       values.finOccupiedDays ?? null,
          }
          await api.upsertMonthlyFinancial(finPayload).catch((e) => {
            console.error('Monthly financial create failed:', e)
          })
        }
      }

      // Pass a one-shot success flag via location state so the detail
      // page can flash "登録成功" without persisting anything in URL/storage.
      navigate(`/properties/${saved.id}`, {
        state: editing ? { updated: true } : { created: true },
      })
    } catch (e) {
      setErr(String(e))
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link to={editing ? `/properties/${id}` : '/properties'} className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1">
        <ArrowLeft size={12} /> 戻る
      </Link>

      <h1 className="text-lg font-bold text-gray-900">{editing ? '物件編集' : '物件登録'}</h1>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-4 min-w-0">

      {err && (
        <Card className="border-red-200">
          <CardContent className="p-3 flex items-center gap-2 text-red-700 text-xs">
            <AlertCircle size={14} /> {err}
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        {/* — Horizontal tab nav. In edit mode, only "Property Information"
            applies (lease/financial/docs are added from the detail page
            after registration), so the nav is hidden. Tabs use `hidden`
            instead of conditional rendering to keep all fields registered
            with react-hook-form across switches. */}
        {!editing && (
          /* Tab nav — visually matches the PropertyDetailPage tab bar so
             "registration" and "detail" feel like the same surface.
             Active tab gets a soft accent background + matching border. */
          <div className="border-b border-gray-200 bg-white rounded-t-lg">
            <div className="flex gap-0.5 overflow-x-auto px-1 pt-1">
              {FORM_TABS.map(({ key, jp, icon: Icon, soft, text }) => {
                const active = activeTab === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={cn(
                      'group flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-all whitespace-nowrap rounded-t-md',
                      active
                        ? cn(text, soft, 'border-current')
                        : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50',
                    )}
                  >
                    <Icon size={13} className={active ? text : 'text-gray-400 group-hover:text-gray-600'} />
                    {jp}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB: PROPERTY INFORMATION
            (identification → classification → location → building →
             management → purchase → cost/currency)
           ============================================================ */}
        <div className={cn('space-y-3', activeTab !== 'property' && !editing && 'hidden')}>

        {/* — Identification — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">物件識別情報</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="物件ID (Property ID)" colSpan={2}>
                <Input
                  value={id ?? '登録時に自動採番'}
                  disabled
                  className="bg-gray-50 text-gray-500 font-mono text-[11px]"
                />
              </Field>
              <Field label="棟NO *" error={errors.buildingCode?.message}>
                <Input {...register('buildingCode')} placeholder="例: NYC, TKY" />
              </Field>
              <Field label="部屋番号" error={errors.roomNumber?.message}>
                <Input {...register('roomNumber')} placeholder="区分所有の場合 (例: 2401)" />
              </Field>
              <Field label="物件名 *" error={errors.name?.message} colSpan={2}>
                <Input {...register('name')} placeholder="建物名・マンション名・施設名" />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* — Classification & Status — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">分類・ステータス</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="物件種別" error={errors.category?.message}>
                <Select {...register('category')}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                </Select>
              </Field>
              <Field label="所在区分" error={errors.location?.message}>
                <Select {...register('location')}>
                  <option value="DOMESTIC">国内 (Domestic)</option>
                  <option value="OVERSEAS">海外 (Overseas)</option>
                </Select>
              </Field>
              <Field label="ステータス" error={errors.status?.message}>
                <Select {...register('status')}>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </Select>
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* — Address — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">所在地</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="国 (Country)" error={errors.country?.message}>
                <Select {...register('country')}>
                  {COUNTRIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.jp} ({c.en})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="都道府県" error={errors.prefecture?.message}>
                <Input {...register('prefecture')} placeholder="東京都 / New York" />
              </Field>
              <Field label="住所 (Address)" error={errors.address?.message}>
                <Input {...register('address')} placeholder="番地・ストリート" />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* — Physical specifications — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">建物仕様</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="構造" error={errors.structure?.message}>
                <Select {...register('structure')}>
                  <option value="">—</option>
                  {STRUCTURES.map((s) => <option key={s} value={s}>{STRUCTURE_LABEL[s]}</option>)}
                </Select>
              </Field>
              <Field label="築年月日" error={errors.constructionDate?.message}>
                <Input type="date" {...register('constructionDate')} />
              </Field>
              <Field label="権利形態" error={errors.rightsType?.message}>
                <Select {...register('rightsType')}>
                  <option value="">—</option>
                  {RIGHTS.map((r) => <option key={r} value={r}>{RIGHTS_LABEL[r]}</option>)}
                </Select>
              </Field>
              <Field label="専有面積 (㎡)" error={errors.floorArea?.message}>
                <Input type="number" step="0.1" {...register('floorArea')} placeholder="m²" />
              </Field>
              <Field label="土地面積 (㎡)" error={errors.landArea?.message}>
                <Input type="number" step="0.1" {...register('landArea')} placeholder="一棟・戸建の場合" />
              </Field>
              <Field label="階数" error={errors.floors?.message}>
                <Input type="number" {...register('floors')} />
              </Field>
              <Field label="総戸数" error={errors.totalUnits?.message}>
                <Input type="number" {...register('totalUnits')} />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* — Management — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">管理情報</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="管理形態" error={errors.managementType?.message}>
                <Select {...register('managementType')}>
                  <option value="">—</option>
                  {MGMT_TYPES.map((m) => <option key={m} value={m}>{MGMT_LABEL[m]}</option>)}
                </Select>
              </Field>
              <Field label="管理会社" error={errors.managementCompany?.message}>
                <Input {...register('managementCompany')} />
              </Field>
              <Field label="社内担当者" error={errors.personInCharge?.message}>
                <Input {...register('personInCharge')} placeholder="氏名" />
              </Field>
            </div>
          </CardContent>
        </Card>

        </div>
        {/* /TAB: PROPERTY INFORMATION */}

        {/* ============================================================
            TAB: PURCHASE INFORMATION
            (purchase info → cost/currency)
           ============================================================ */}
        <div className={cn('space-y-3', activeTab !== 'purchase' && !editing && 'hidden')}>
        {/* — Purchase Information (購入情報) — per project spec — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">購入情報 (Purchase Information)</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="購入日 (売買契約日または決済日)" error={errors.acquisitionDate?.message}>
                <Input type="date" {...register('acquisitionDate')} />
              </Field>
              <Field label="購入価格 (物件本体価格・円)" error={errors.purchasePrice?.message}>
                <Input type="number" {...register('purchasePrice')} placeholder="例: 99000000" />
              </Field>
              <Field label="諸費用 (仲介手数料・登記・税金等・円)" error={errors.acquisitionExpenses?.message}>
                <Input type="number" {...register('acquisitionExpenses')} placeholder="例: 3000000" />
              </Field>
            </div>

            {/* 総取得価格 — derived from 購入価格 + 諸費用 (read-only) */}
            <div className="bg-gray-50 rounded px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-gray-600 font-medium">総取得価格 (購入価格＋諸費用)</span>
              <span className="text-gray-900 font-bold tabular-nums">{fmtJpy(totalAcquisitionPrice)}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="売主 (Seller)" error={errors.sellerName?.message}>
                <Input {...register('sellerName')} placeholder="売主名" />
              </Field>
              <Field label="仲介会社 (Brokerage)" error={errors.brokerageCompany?.message}>
                <Input {...register('brokerageCompany')} placeholder="仲介会社名" />
              </Field>
            </div>

            {/* File attachments — backend storage in Phase 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="契約書ファイル (売買契約書)">
                <input
                  type="file"
                  disabled
                  className="w-full text-xs rounded border border-dashed border-gray-300 bg-gray-50 px-2 py-1.5 text-gray-400 cursor-not-allowed"
                  title="Phase 2 でファイルアップロード対応予定"
                />
              </Field>
              <Field label="決済書類 (Closing Statement 等)">
                <input
                  type="file"
                  disabled
                  className="w-full text-xs rounded border border-dashed border-gray-300 bg-gray-50 px-2 py-1.5 text-gray-400 cursor-not-allowed"
                  title="Phase 2 でファイルアップロード対応予定"
                />
              </Field>
            </div>
            <p className="text-[10px] text-gray-400 -mt-1">※ ファイルアップロードは Phase 2 で実装予定 (S3 連携)</p>

            <Field label="取得時メモ (特記事項)" error={errors.acquisitionMemo?.message}>
              <textarea
                {...register('acquisitionMemo')}
                rows={2}
                placeholder="特記事項・交渉メモなど"
                className="w-full text-xs rounded border border-gray-200 px-2 py-1.5 focus:outline-none focus:border-blue-500"
              />
            </Field>
          </CardContent>
        </Card>

        {/* — Cost / Currency — */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">取得金額・通貨</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="現地通貨" error={errors.localCurrency?.message}>
                <Select {...register('localCurrency')}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="為替レート (1USD等 → JPY)" error={errors.exchangeRate?.message}>
                <Input type="number" step="0.01" {...register('exchangeRate')} disabled={localCurrency === 'JPY'} />
              </Field>
              <Field label={isUsd ? '取得額 (現地通貨)' : '取得額 (円)'} error={errors.acquisitionCostLocal?.message}>
                <Input type="number" {...register('acquisitionCostLocal')} />
              </Field>
            </div>

            {isUsd && (
              <div className="text-[11px] text-blue-700 bg-blue-50 rounded px-3 py-2">
                JPY 換算 = {fmtUsd(Number(acquisitionCostLocal) || 0)} × ¥{Number(exchangeRate || 1).toFixed(2)} = <span className="font-bold">{fmtJpy(acquisitionCostJpy)}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="簿価 (円)" error={errors.bookValue?.message}>
                <Input type="number" {...register('bookValue')} />
              </Field>
              <Field label="固都税 年額 (円)" error={errors.annualPropertyTax?.message}>
                <Input type="number" {...register('annualPropertyTax')} />
              </Field>
              <Field label="管理費等 月額 (円)" error={errors.managementFeeMonthly?.message}>
                <Input type="number" {...register('managementFeeMonthly')} />
              </Field>
            </div>

            <Field label="メモ" error={errors.memo?.message}>
              <textarea
                {...register('memo')}
                rows={2}
                className="w-full text-xs rounded border border-gray-200 px-2 py-1.5 focus:outline-none focus:border-blue-500"
              />
            </Field>
          </CardContent>
        </Card>

        </div>
        {/* /TAB: PURCHASE INFORMATION */}

        {/* The sections below only apply at registration time. Editing
            uses the dedicated tabs on the Property Detail page. */}
        {!editing && (
          <>
            {/* ============================================================
                TAB: RENTAL CONTRACT
               ============================================================ */}
            <div className={cn('space-y-3', activeTab !== 'lease' && 'hidden')}>
            {/* — Initial Lease (賃貸契約情報) — per project spec 5.1 — */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-gray-800">賃貸契約情報 (Rental Contract)</h2>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      開始日・終了日・月額賃料を入力すると登録時に初期契約も自動作成されます (空欄なら作成スキップ)
                    </p>
                  </div>
                </div>
                <input type="hidden" {...register('includeLease')} />
                <div className="space-y-3">

                    {/* Contract ID — auto-issued on submit */}
                    <Field label="契約ID (Contract ID)" colSpan={2}>
                      <Input
                        value="登録時に自動採番"
                        disabled
                        className="bg-gray-50 text-gray-500 font-mono text-[11px]"
                      />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <Field label="入居者名 (個人または法人名)" error={errors.leaseTenantName?.message}>
                        <Input {...register('leaseTenantName')} placeholder="個人名 / 法人名" />
                      </Field>
                      <Field label="入居者種別">
                        <Select {...register('leaseTenantType')}>
                          <option value="INDIVIDUAL">個人 (Individual)</option>
                          <option value="CORPORATE">法人 (Corporate)</option>
                        </Select>
                      </Field>
                      <Field label="契約ステータス">
                        <Select {...register('leaseStatus')}>
                          {LEASE_STATUSES.map((s) => <option key={s} value={s}>{LEASE_STATUS_LABEL[s]}</option>)}
                        </Select>
                      </Field>

                      <Field label="契約開始日 (賃貸開始日)" error={errors.leaseStart?.message}>
                        <Input type="date" {...register('leaseStart')} />
                      </Field>
                      <Field label="契約終了日 (賃貸終了日)" error={errors.leaseEnd?.message}>
                        <Input type="date" {...register('leaseEnd')} />
                      </Field>
                      <Field label="月額賃料 (基本賃料・円)" error={errors.leaseMonthlyRent?.message}>
                        <Input type="number" {...register('leaseMonthlyRent')} />
                      </Field>

                      <Field label="共益費・管理費 (入居者負担分・円)" error={errors.leaseCommonAreaFee?.message}>
                        <Input type="number" {...register('leaseCommonAreaFee')} />
                      </Field>
                      <Field label="敷金 (預かり金・円)" error={errors.leaseSecurityDeposit?.message}>
                        <Input type="number" {...register('leaseSecurityDeposit')} />
                      </Field>
                      <Field label="礼金 (収入計上分・円)" error={errors.leaseKeyMoney?.message}>
                        <Input type="number" {...register('leaseKeyMoney')} />
                      </Field>

                      <Field label="更新料 (更新時収入・円)" error={errors.leaseRenewalFee?.message}>
                        <Input type="number" {...register('leaseRenewalFee')} />
                      </Field>
                      <Field label="管理委託料 月額 (オーナー側・円)" error={errors.leaseManagementTrustFee?.message}>
                        <Input type="number" {...register('leaseManagementTrustFee')} />
                      </Field>
                      <Field label="保証会社 (利用している場合)" error={errors.leaseGuarantorCompany?.message}>
                        <Input {...register('leaseGuarantorCompany')} placeholder="保証会社名" />
                      </Field>
                    </div>

                    <h3 className="text-xs font-semibold text-gray-600 mt-2">入居者連絡先</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Field label="電話番号" error={errors.leaseTenantPhone?.message}>
                        <Input {...register('leaseTenantPhone')} placeholder="03-1234-5678" />
                      </Field>
                      <Field label="メールアドレス" error={errors.leaseTenantEmail?.message}>
                        <Input type="email" {...register('leaseTenantEmail')} placeholder="tenant@example.com" />
                      </Field>
                    </div>

                    <Field label="契約書 (賃貸借契約書の添付)">
                      <input
                        type="file"
                        disabled
                        className="w-full text-xs rounded border border-dashed border-gray-300 bg-gray-50 px-2 py-1.5 text-gray-400 cursor-not-allowed"
                        title="Phase 2 でファイルアップロード対応予定"
                      />
                      <p className="text-[10px] text-gray-400 mt-0.5">※ Phase 2 で S3 連携予定</p>
                    </Field>

                    <Field label="メモ">
                      <textarea
                        {...register('leaseNotes')}
                        rows={2}
                        className="w-full text-xs rounded border border-gray-200 px-2 py-1.5 focus:outline-none focus:border-blue-500"
                      />
                    </Field>
                </div>
              </CardContent>
            </Card>
            </div>
            {/* /TAB: RENTAL CONTRACT */}

            {/* ============================================================
                TAB: REVENUE & EXPENSES
               ============================================================ */}
            <div className={cn('space-y-3', activeTab !== 'finance' && 'hidden')}>
            {/* — Initial Revenue + Expense — fields shown directly; rows
                only get created if year/month are set and any amount > 0 */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-gray-800">収益・経費 (Revenue & Expenses)</h2>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      対象年月＋金額を入力すると登録時に初月の実績が自動作成されます (空欄なら作成スキップ)
                    </p>
                  </div>
                </div>
                <input type="hidden" {...register('includeFinancial')} />
                <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <Field label="対象年" error={errors.finYear?.message}>
                        <Input type="number" {...register('finYear')} />
                      </Field>
                      <Field label="対象月 (1-12)" error={errors.finMonth?.message}>
                        <Input type="number" min={1} max={12} {...register('finMonth')} />
                      </Field>
                      <Field label="占有日数" error={errors.finOccupiedDays?.message}>
                        <Input type="number" min={0} max={31} {...register('finOccupiedDays')} />
                      </Field>
                      <Field label="期間日数" error={errors.finDaysInPeriod?.message}>
                        <Input type="number" min={1} max={31} {...register('finDaysInPeriod')} />
                      </Field>
                    </div>
                    <h3 className="text-xs font-semibold text-gray-600 mt-2">収益 (Revenue)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <Field label="賃料収入 (円)">
                        <Input type="number" {...register('finRentalIncome')} />
                      </Field>
                    </div>
                    <h3 className="text-xs font-semibold text-gray-600 mt-2">経費 (Expenses)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <Field label="管理費 (円)">
                        <Input type="number" {...register('finManagementFee')} />
                      </Field>
                      <Field label="管理委託料 (円)">
                        <Input type="number" {...register('finManagementTrustFee')} />
                      </Field>
                      <Field label="修繕費 (円)">
                        <Input type="number" {...register('finRepairFee')} />
                      </Field>
                      <Field label="保険料 (円)">
                        <Input type="number" {...register('finInsuranceFee')} />
                      </Field>
                      <Field label="固定資産税 月額 (円)">
                        <Input type="number" {...register('finPropertyTax')} />
                      </Field>
                      <Field label="HOA費 (円)">
                        <Input type="number" {...register('finHoaFee')} />
                      </Field>
                      <Field label="その他経費 (円)">
                        <Input type="number" {...register('finOtherExpenses')} />
                      </Field>
                    </div>
                </div>
              </CardContent>
            </Card>
            </div>
            {/* /TAB: REVENUE & EXPENSES */}

            {/* ============================================================
                TAB: DOCUMENTS & REPAIR
               ============================================================ */}
            <div className={cn('space-y-3', activeTab !== 'docs' && 'hidden')}>
            {/* — Documents + Repair placeholder — */}
            <Card>
              <CardContent className="p-4 space-y-2">
                <h2 className="text-sm font-semibold text-gray-800">書類・修繕履歴 (Documents & Repair)</h2>
                <p className="text-[11px] text-gray-500">
                  ※ ファイルアップロードと修繕記録は登録完了後の <span className="font-medium">物件詳細ページ</span> から追加できます (Phase 2 で API 連携予定)。
                </p>
              </CardContent>
            </Card>
            </div>
            {/* /TAB: DOCUMENTS & REPAIR */}
          </>
        )}

        <div className="flex items-center gap-2">
          <Button type="submit" disabled={saving} className="gap-1.5">
            <Save size={13} /> {saving ? '保存中…' : (editing ? '更新する' : '登録する')}
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>キャンセル</Button>
        </div>
      </form>

        </div>
        {/* /Left column (form) */}

        {/* — Right sidebar: live preview, sticky.
              Fills the previously-empty right side so the page reads as
              "form on the left + summary on the right". Hidden on small
              screens (< xl) — the form goes full-width there. */}
        <aside className="hidden xl:block">
          <div className="sticky top-4 space-y-3">
            <Card className="overflow-hidden border-blue-100">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <Eye size={14} />
                  <p className="text-xs font-semibold uppercase tracking-wide">Live Preview</p>
                </div>
                <p className="text-[10px] text-blue-100 mt-0.5">入力中の物件サマリー</p>
              </div>
              <CardContent className="p-4 space-y-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase text-gray-400 font-semibold">物件名</p>
                  <p className="text-sm font-bold text-gray-900 truncate mt-0.5">{watched.name || '—'}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {watched.buildingCode || '—'} / {watched.roomNumber || '—'}
                  </p>
                </div>
                <div className="border-t border-gray-100 pt-3">
                  <p className="text-[10px] uppercase text-gray-400 font-semibold">所在地</p>
                  <p className="text-[11px] text-gray-700 flex items-center gap-1 mt-0.5">
                    <MapPin size={10} className="text-gray-400" />
                    {watched.prefecture || '—'} · {watched.country || '日本'}
                  </p>
                  {watched.address && <p className="text-[10px] text-gray-500 mt-0.5">{watched.address}</p>}
                </div>
                <div className="border-t border-gray-100 pt-3 grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-semibold">種別</p>
                    <p className="text-[11px] text-gray-700 mt-0.5">{CATEGORY_LABEL[watched.category]?.split(' ')[0] ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-semibold">状態</p>
                    <p className="text-[11px] text-gray-700 mt-0.5">{STATUS_LABEL[watched.status] ?? '—'}</p>
                  </div>
                </div>
                <div className="border-t border-gray-100 pt-3">
                  <p className="text-[10px] uppercase text-gray-400 font-semibold">取得額</p>
                  {isUsd && Number(watched.acquisitionCostLocal) > 0 && (
                    <p className="text-[11px] text-blue-700 font-medium tabular-nums mt-0.5">
                      {fmtUsd(Number(watched.acquisitionCostLocal))} <span className="text-gray-400">@ ¥{Number(watched.exchangeRate || 1).toFixed(2)}</span>
                    </p>
                  )}
                  <p className="text-base font-bold text-emerald-700 tabular-nums">
                    {fmtJpy(acquisitionCostJpy || totalAcquisitionPrice)}
                  </p>
                </div>

                {/* Lease summary if filled */}
                {watched.leaseMonthlyRent ? (
                  <div className="border-t border-gray-100 pt-3 bg-cyan-50/40 -mx-4 px-4 py-2">
                    <p className="text-[10px] uppercase text-cyan-700 font-semibold">初期リース契約 (Lease)</p>
                    <p className="text-sm font-bold text-cyan-700 tabular-nums mt-0.5">{fmtJpy(Number(watched.leaseMonthlyRent))} <span className="text-[10px] text-gray-500">/月</span></p>
                    {watched.leaseTenantName && <p className="text-[10px] text-gray-600">{watched.leaseTenantName}</p>}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="border-gray-200">
              <CardContent className="p-3 text-[10px] text-gray-500 leading-relaxed">
                <p className="font-semibold text-gray-700 mb-1">💡 Tips</p>
                <p>• 賃貸契約タブで開始日・終了日・月額賃料を入れると初期契約も同時作成</p>
                <p>• 収益・経費タブで対象年月＋金額を入れると初月実績も同時作成</p>
              </CardContent>
            </Card>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Field({ label, error, colSpan, children }: {
  label: string; error?: string; colSpan?: number; children: React.ReactNode
}) {
  return (
    <div className={cn(colSpan === 2 && 'md:col-span-2')}>
      <label className="block text-[11px] font-medium text-gray-600 mb-1">{label}</label>
      {children}
      {error && <p className="text-[10px] text-red-600 mt-0.5">{error}</p>}
    </div>
  )
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'w-full text-xs rounded border border-gray-200 bg-white px-2 py-1.5 focus:outline-none focus:border-blue-500',
        props.className,
      )}
    />
  )
}
