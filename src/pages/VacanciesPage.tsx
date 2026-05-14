import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Home, Download, ArrowRight, Plus, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useVacancyStore } from '@/store/vacancyStore'
import { usePropertyStore } from '@/store/propertyStore'
import { useLeaseStore } from '@/store/leaseStore'
import { fmtJPY, fmtDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { VacancyRecord, VacancyRecruitingMedia } from '@/types'

const MEDIA_OPTIONS: VacancyRecruitingMedia[] = ['SUUMO', 'HOMES', 'at home', '仲介会社', 'その他']

type FormData = Omit<VacancyRecord, 'id'>

const EMPTY_FORM: FormData = {
  propertyId: '',
  unit: '',
  vacancyStartDate: '',
  expectedEndDate: '',
  offeringRent: 0,
  recruitingMedia: [],
  previewCount: 0,
  applicationCount: 0,
  notes: '',
}

export default function VacanciesPage() {
  const navigate = useNavigate()
  const { vacancies, addVacancy, updateVacancy, deleteVacancy } = useVacancyStore()
  const { properties } = usePropertyStore()
  const { leases } = useLeaseStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  const enriched = useMemo(() =>
    vacancies.map(v => {
      const prop = propertyMap[v.propertyId]
      const vacancyDays = Math.floor((Date.now() - new Date(v.vacancyStartDate).getTime()) / 86_400_000)
      const totalLoss = Math.round((vacancyDays / 30) * v.offeringRent)
      return { ...v, prop, vacancyDays, totalLoss }
    }).sort((a, b) => b.vacancyDays - a.vacancyDays),
    [vacancies, propertyMap]
  )

  const summary = useMemo(() => {
    const totalUnits = properties.reduce((s, p) => s + (p.totalUnits ?? p.ownedUnits ?? 1), 0)
    const vacantUnits = vacancies.length
    const occupancyRate = totalUnits > 0 ? ((totalUnits - vacantUnits) / totalUnits) * 100 : 100
    const totalMonthlyLoss = vacancies.reduce((s, v) => s + v.offeringRent, 0)
    const totalLoss = enriched.reduce((s, v) => s + v.totalLoss, 0)
    return { totalUnits, vacantUnits, occupancyRate, totalMonthlyLoss, totalLoss }
  }, [properties, leases, vacancies, enriched])

  function openAdd() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, propertyId: properties[0]?.id ?? '' })
    setDialogOpen(true)
  }

  function openEdit(v: (typeof enriched)[0]) {
    setEditingId(v.id)
    setForm({
      propertyId: v.propertyId,
      unit: v.unit ?? '',
      vacancyStartDate: v.vacancyStartDate,
      expectedEndDate: v.expectedEndDate ?? '',
      offeringRent: v.offeringRent,
      recruitingMedia: [...v.recruitingMedia],
      previewCount: v.previewCount,
      applicationCount: v.applicationCount,
      notes: v.notes,
    })
    setDialogOpen(true)
  }

  function handleSave() {
    const payload: FormData = {
      ...form,
      unit: form.unit || undefined,
      expectedEndDate: form.expectedEndDate || undefined,
    } as FormData
    if (editingId) {
      updateVacancy(editingId, payload)
    } else {
      addVacancy(payload)
    }
    setDialogOpen(false)
  }

  function handleDelete(id: string) {
    deleteVacancy(id)
    setDeleteConfirmId(null)
  }

  function toggleMedia(m: VacancyRecruitingMedia) {
    setForm(f => ({
      ...f,
      recruitingMedia: f.recruitingMedia.includes(m)
        ? f.recruitingMedia.filter(x => x !== m)
        : [...f.recruitingMedia, m],
    }))
  }

  function handleExportCSV() {
    const headers = ['物件名', '区画', '空室開始日', '退去日または募集開始日', '空室日数', '募集賃料', '内見数', '申込数', '募集媒体', '累計損失（概算）', '募集メモ']
    const rows = enriched.map(v => [
      v.prop?.name ?? '',
      v.unit ?? '',
      v.vacancyStartDate,
      v.expectedEndDate ?? '',
      v.vacancyDays,
      v.offeringRent,
      v.previewCount,
      v.applicationCount,
      v.recruitingMedia.join('・'),
      v.totalLoss,
      v.notes,
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = '空室管理レポート.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const vacancyDaysForForm = form.vacancyStartDate
    ? Math.max(0, Math.floor((Date.now() - new Date(form.vacancyStartDate).getTime()) / 86_400_000))
    : 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Home size={16} className="text-gray-700" />
          <span className="text-sm font-semibold text-gray-800">空室管理</span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5 text-xs">
            <Download size={13} /> CSV出力
          </Button>
          <Button size="sm" onClick={openAdd} className="gap-1.5 text-xs">
            <Plus size={13} /> 新規登録
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">稼働率</p>
          <p className={cn('text-xl font-bold', summary.occupancyRate >= 95 ? 'text-emerald-700' : summary.occupancyRate >= 85 ? 'text-amber-600' : 'text-red-600')}>
            {summary.occupancyRate.toFixed(1)}%
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">{summary.totalUnits}室中 {summary.vacantUnits}室空室</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">空室件数</p>
          <p className="text-xl font-bold text-red-600">{summary.vacantUnits}<span className="text-xs font-normal text-gray-500 ml-1">件</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">月次空室ロス</p>
          <p className="text-lg font-bold text-orange-700">{fmtJPY(summary.totalMonthlyLoss)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-[10px] text-gray-400 mb-1">累計損失（概算）</p>
          <p className="text-lg font-bold text-red-700">{fmtJPY(summary.totalLoss)}</p>
        </CardContent></Card>
      </div>

      {/* Vacancy list */}
      {enriched.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <div className="text-center">
            <Home size={24} className="mx-auto mb-2 text-gray-300" />
            <p className="text-sm text-gray-400">空室情報がありません</p>
            <button onClick={openAdd} className="text-xs text-blue-600 mt-1 hover:underline">新規登録 →</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {enriched.map(v => (
            <Card key={v.id} className={cn(
              'transition-all hover:shadow-md',
              v.vacancyDays > 180 ? 'border-red-200' : v.vacancyDays > 90 ? 'border-amber-200' : 'border-gray-200'
            )}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {/* Days badge */}
                  <div className={cn(
                    'flex flex-col items-center justify-center rounded-lg p-2.5 min-w-[64px] text-center',
                    v.vacancyDays > 180 ? 'bg-red-50' : v.vacancyDays > 90 ? 'bg-amber-50' : 'bg-gray-50'
                  )}>
                    <p className={cn(
                      'text-2xl font-black leading-none',
                      v.vacancyDays > 180 ? 'text-red-600' : v.vacancyDays > 90 ? 'text-amber-600' : 'text-gray-600'
                    )}>{v.vacancyDays}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">空室日数</p>
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {v.prop?.name ?? '—'}{v.unit ? ` / ${v.unit}` : ''}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {v.prop?.category} · {v.prop?.prefecture} · 空室開始日: {fmtDate(v.vacancyStartDate)}
                          {v.expectedEndDate && ` · 退去日または募集開始日: ${fmtDate(v.expectedEndDate)}`}
                        </p>
                      </div>
                      <Badge
                        variant={v.vacancyDays > 180 ? 'destructive' : v.vacancyDays > 90 ? 'warning' : 'secondary'}
                        className="text-[9px] shrink-0">
                        {v.vacancyDays > 180 ? '長期空室' : v.vacancyDays > 90 ? '要対応' : '募集中'}
                      </Badge>
                    </div>

                    {/* Metrics grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-3 text-xs">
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
                      <div>
                        <p className="text-gray-400 mb-0.5">累計損失（概算）</p>
                        <p className="font-semibold text-red-700">{fmtJPY(v.totalLoss)}</p>
                      </div>
                    </div>

                    {v.notes && (
                      <div className="mt-2">
                        <p className="text-[10px] text-gray-400 mb-0.5">募集メモ</p>
                        <p className="text-[11px] text-gray-500 bg-gray-50 rounded px-2 py-1.5">{v.notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="shrink-0 flex flex-col gap-1">
                    <button
                      onClick={() => navigate(`/properties/${v.propertyId}`)}
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                      title="物件詳細">
                      <ArrowRight size={15} />
                    </button>
                    <button
                      onClick={() => openEdit(v)}
                      className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                      title="編集">
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(v.id)}
                      className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                      title="削除">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm">{editingId ? '空室情報を編集' : '空室情報を新規登録'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-xs">
            {/* 物件 */}
            <div className="space-y-1">
              <Label className="text-xs">物件</Label>
              <select
                value={form.propertyId}
                onChange={e => setForm(f => ({ ...f, propertyId: e.target.value }))}
                className="w-full h-8 px-2 border border-gray-200 rounded text-xs bg-white">
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* 区画 */}
            <div className="space-y-1">
              <Label className="text-xs">区画（任意）</Label>
              <Input
                value={form.unit}
                onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                placeholder="例: 101号室"
                className="h-8 text-xs" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* 空室開始日 */}
              <div className="space-y-1">
                <Label className="text-xs">空室開始日</Label>
                <Input
                  type="date"
                  value={form.vacancyStartDate}
                  onChange={e => setForm(f => ({ ...f, vacancyStartDate: e.target.value }))}
                  className="h-8 text-xs" />
              </div>

              {/* 退去日または募集開始日 */}
              <div className="space-y-1">
                <Label className="text-xs">退去日または募集開始日（任意）</Label>
                <Input
                  type="date"
                  value={form.expectedEndDate}
                  onChange={e => setForm(f => ({ ...f, expectedEndDate: e.target.value }))}
                  className="h-8 text-xs" />
              </div>
            </div>

            {/* 空室日数（自動計算） */}
            {form.vacancyStartDate && (
              <div className="bg-gray-50 rounded p-2 text-xs flex items-center gap-2">
                <span className="text-gray-500">空室日数（自動計算）:</span>
                <span className="font-bold text-gray-800">{vacancyDaysForForm}日</span>
              </div>
            )}

            {/* 募集賃料 */}
            <div className="space-y-1">
              <Label className="text-xs">募集賃料（円/月）</Label>
              <Input
                type="number"
                value={form.offeringRent || ''}
                onChange={e => setForm(f => ({ ...f, offeringRent: Number(e.target.value) }))}
                placeholder="例: 150000"
                className="h-8 text-xs" />
            </div>

            {/* 募集媒体 */}
            <div className="space-y-1">
              <Label className="text-xs">募集媒体</Label>
              <div className="flex flex-wrap gap-2">
                {MEDIA_OPTIONS.map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMedia(m)}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-xs border transition-colors',
                      form.recruitingMedia.includes(m)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                    )}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* 内見数 */}
              <div className="space-y-1">
                <Label className="text-xs">内見数</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.previewCount}
                  onChange={e => setForm(f => ({ ...f, previewCount: Number(e.target.value) }))}
                  className="h-8 text-xs" />
              </div>

              {/* 申込数 */}
              <div className="space-y-1">
                <Label className="text-xs">申込数</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.applicationCount}
                  onChange={e => setForm(f => ({ ...f, applicationCount: Number(e.target.value) }))}
                  className="h-8 text-xs" />
              </div>
            </div>

            {/* 募集メモ */}
            <div className="space-y-1">
              <Label className="text-xs">募集メモ（条件変更履歴等）</Label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3}
                placeholder="条件変更履歴、内見所感など..."
                className="w-full px-3 py-2 border border-gray-200 rounded text-xs resize-none focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setDialogOpen(false)} className="text-xs">キャンセル</Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={!form.propertyId || !form.vacancyStartDate || form.offeringRent <= 0}
                className="text-xs">
                {editingId ? '更新' : '登録'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">空室情報を削除しますか？</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-gray-500 mt-1">この操作は取り消せません。</p>
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setDeleteConfirmId(null)} className="text-xs">キャンセル</Button>
            <Button size="sm" variant="destructive" onClick={() => handleDelete(deleteConfirmId!)} className="text-xs">削除</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
