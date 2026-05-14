import { useState, useRef } from 'react'
import { Upload, Download, CheckCircle2, AlertCircle, FileText, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { usePropertyStore } from '@/store/propertyStore'
import { useLeaseStore } from '@/store/leaseStore'
import { useFinancialStore } from '@/store/financialStore'
import { useRepairStore } from '@/store/repairStore'
import { cn } from '@/utils/cn'

type ImportType = 'property' | 'lease' | 'financial' | 'repair'

interface ImportTab {
  id: ImportType
  label: string
  description: string
  headers: string[]
  sampleRow: (string | number)[]
  requiredCols: string[]
}

const IMPORT_TABS: ImportTab[] = [
  {
    id: 'property',
    label: '物件',
    description: '物件マスタの一括登録・更新',
    headers: ['名称', '種別', '所在地区分', '状態', '国', '都道府県', '住所', '床面積', '築年数', '取得日', '取得総額（円）', '現在評価額', 'ローン残高', '帳簿価格', '年間減価償却', '備考'],
    sampleRow: ['渋谷区サンプルマンション', '区分マンション', '国内', '保有中', '日本', '東京都', '渋谷区○○1-2-3', '55.0', '2022-01-15', '60000000', '65000000', '38000000', '55000000', '1200000', '駅徒歩5分'],
    requiredCols: ['名称', '取得総額（円）', '現在評価額', 'ローン残高', '帳簿価格'],
  },
  {
    id: 'lease',
    label: 'リース契約',
    description: '賃貸借契約の一括登録',
    headers: ['物件ID', 'テナント名', 'テナント種別', '区画', '床面積', '契約開始日', '契約終了日', '更新通知日', '月額賃料', '共益費', '敷金', '礼金', '状態', '備考'],
    sampleRow: ['prop-001', '田中 太郎', '個人', '101号室', '45.5', '2023-04-01', '2025-03-31', '2025-01-31', '120000', '5000', '240000', '120000', '契約中', ''],
    requiredCols: ['物件ID', 'テナント名', '月額賃料', '契約開始日', '契約終了日'],
  },
  {
    id: 'financial',
    label: '収支データ',
    description: '月次収支データの一括登録',
    headers: ['物件ID', '年', '月', '賃料収入', '共益費収入', '駐車場収入', 'その他収入', '管理費', '修繕費', '保険料', '固定資産税', 'その他経費', 'ローン返済', 'ローン利息', '月間減価償却'],
    sampleRow: ['prop-001', '2025', '6', '180000', '8000', '0', '0', '18000', '5000', '2000', '10000', '3000', '85000', '22000', '100000'],
    requiredCols: ['物件ID', '年', '月', '賃料収入'],
  },
  {
    id: 'repair',
    label: '修繕履歴',
    description: '修繕・工事履歴の一括登録',
    headers: ['物件ID', '報告日', 'カテゴリ', '内容', '業者', '見積金額', '実績金額', '完了日', '状態', '備考'],
    sampleRow: ['prop-001', '2025-05-01', '設備修繕', 'エアコン交換', '○○設備株式会社', '150000', '148000', '2025-05-10', 'completed', ''],
    requiredCols: ['物件ID', '報告日', '内容', '見積金額'],
  },
]

type ParseResult = { headers: string[]; rows: Record<string, string>[]; error?: string }

function parseCSV(text: string): ParseResult {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim())
  if (lines.length < 2) return { headers: [], rows: [], error: 'データが不足しています（ヘッダー行と1行以上のデータが必要です）' }

  const parseRow = (line: string): string[] => {
    const result: string[] = []
    let current = ''
    let inQuote = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { current += '"'; i++ }
        else inQuote = !inQuote
      } else if (ch === ',' && !inQuote) {
        result.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
    result.push(current.trim())
    return result
  }

  // Strip BOM if present
  const firstLine = lines[0].startsWith('﻿') ? lines[0].slice(1) : lines[0]
  const headers = parseRow(firstLine)
  const rows = lines.slice(1).map(l => {
    const vals = parseRow(l)
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => { obj[h] = vals[i] ?? '' })
    return obj
  }).filter(r => Object.values(r).some(v => v !== ''))

  return { headers, rows }
}

function downloadTemplate(tab: ImportTab) {
  const rows = [tab.headers, tab.sampleRow]
  const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `template_${tab.id}.csv`; a.click()
  URL.revokeObjectURL(url)
}

export default function ImportPage() {
  const [activeTab, setActiveTab] = useState<ImportType>('property')
  const [parsed, setParsed] = useState<ParseResult | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ success: number; failed: number } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { addProperty } = usePropertyStore()
  const { addLease } = useLeaseStore()
  const { addFinancial } = useFinancialStore()
  const { addRepair } = useRepairStore()

  const tab = IMPORT_TABS.find(t => t.id === activeTab)!

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setImportResult(null)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setParsed(parseCSV(text))
    }
    reader.readAsText(file, 'UTF-8')
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (!file || !file.name.endsWith('.csv')) return
    setFileName(file.name)
    setImportResult(null)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setParsed(parseCSV(text))
    }
    reader.readAsText(file, 'UTF-8')
  }

  function handleClear() {
    setParsed(null)
    setFileName(null)
    setImportResult(null)
  }

  function handleImport() {
    if (!parsed || parsed.rows.length === 0) return
    setImporting(true)
    let success = 0
    let failed = 0

    parsed.rows.forEach(row => {
      try {
        if (activeTab === 'property') {
          addProperty({
            name: row['名称'] || '（名称なし）',
            category: (row['種別'] as any) || '区分マンション',
            location: (row['所在地区分'] as any) || '国内',
            status: (row['状態'] as any) || '保有中',
            country: row['国'] || '日本',
            prefecture: row['都道府県'] || '',
            address: row['住所'] || '',
            floorArea: parseFloat(row['床面積']) || 0,
            constructionDate: '',
            acquisitionDate: row['取得日'] || new Date().toISOString().split('T')[0],
            acquisitionCostJPY: parseInt(row['取得総額（円）']) || 0,
            localCurrency: 'JPY',
            exchangeRate: 1,
            acquisitionCostLocal: parseInt(row['取得総額（円）']) || 0,
            currentValuation: parseInt(row['現在評価額']) || 0,
            loanBalance: parseInt(row['ローン残高']) || 0,
            bookValue: parseInt(row['帳簿価格']) || 0,
            depreciationYearly: parseInt(row['年間減価償却']) || 0,
            managementCompany: '',
            remarks: row['備考'] || '',
          })
          success++
        } else if (activeTab === 'lease') {
          addLease({
            propertyId: row['物件ID'] || '',
            tenantName: row['テナント名'] || '',
            tenantType: (row['テナント種別'] as any) || '個人',
            unit: row['区画'] || undefined,
            floorArea: parseFloat(row['床面積']) || 0,
            startDate: row['契約開始日'] || '',
            endDate: row['契約終了日'] || '',
            renewalNoticeDate: row['更新通知日'] || '',
            monthlyRent: parseInt(row['月額賃料']) || 0,
            commonAreaFee: parseInt(row['共益費']) || 0,
            securityDeposit: parseInt(row['敷金']) || 0,
            keyMoney: parseInt(row['礼金']) || 0,
            status: (row['状態'] as any) || '契約中',
            notes: row['備考'] || '',
          })
          success++
        } else if (activeTab === 'financial') {
          addFinancial({
            propertyId: row['物件ID'] || '',
            year: parseInt(row['年']) || new Date().getFullYear(),
            month: parseInt(row['月']) || new Date().getMonth() + 1,
            rentalIncome: parseInt(row['賃料収入']) || 0,
            commonAreaFee: parseInt(row['共益費収入']) || 0,
            parkingIncome: parseInt(row['駐車場収入']) || 0,
            otherIncome: parseInt(row['その他収入']) || 0,
            managementFee: parseInt(row['管理費']) || 0,
            repairFee: parseInt(row['修繕費']) || 0,
            insuranceFee: parseInt(row['保険料']) || 0,
            propertyTax: parseInt(row['固定資産税']) || 0,
            otherExpenses: parseInt(row['その他経費']) || 0,
            loanRepayment: parseInt(row['ローン返済']) || 0,
            loanInterest: parseInt(row['ローン利息']) || 0,
            depreciationMonthly: parseInt(row['月間減価償却']) || 0,
          })
          success++
        } else if (activeTab === 'repair') {
          addRepair({
            propertyId: row['物件ID'] || '',
            reportedDate: row['報告日'] || new Date().toISOString().split('T')[0],
            category: (row['カテゴリ'] as any) || 'その他',
            description: row['内容'] || '',
            contractor: row['業者'] || '',
            costEstimate: parseInt(row['見積金額']) || 0,
            costActual: row['実績金額'] ? parseInt(row['実績金額']) : undefined,
            completedDate: row['完了日'] || undefined,
            status: (row['状態'] as any) || 'planned',
            notes: row['備考'] || '',
          })
          success++
        }
      } catch {
        failed++
      }
    })

    setImporting(false)
    setImportResult({ success, failed })
    setParsed(null)
    setFileName(null)
  }

  const missingRequired = tab.requiredCols.filter(
    col => parsed && !parsed.headers.includes(col)
  )
  const canImport = parsed && !parsed.error && parsed.rows.length > 0 && missingRequired.length === 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Upload size={16} className="text-gray-700" />
        <span className="text-sm font-semibold text-gray-800">CSVインポート</span>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-200">
        {IMPORT_TABS.map(t => (
          <button
            key={t.id}
            onClick={() => { setActiveTab(t.id); handleClear() }}
            className={cn(
              'px-4 py-2 text-xs font-medium border-b-2 transition-colors -mb-px',
              activeTab === t.id
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: template + instructions */}
        <div className="space-y-3">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs">テンプレートと手順</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs text-gray-600">
              <p>{tab.description}</p>
              <ol className="space-y-1.5 list-decimal list-inside text-gray-500">
                <li>テンプレートCSVをダウンロード</li>
                <li>Excelまたはスプレッドシートで編集</li>
                <li>CSVで保存（UTF-8推奨）</li>
                <li>右のエリアにドロップまたはアップロード</li>
                <li>プレビューを確認してインポート実行</li>
              </ol>
              <Button
                size="sm"
                variant="outline"
                className="w-full gap-1.5 text-xs"
                onClick={() => downloadTemplate(tab)}>
                <Download size={13} /> テンプレートCSVダウンロード
              </Button>
              <div className="bg-amber-50 border border-amber-100 rounded p-2 text-[10px] text-amber-700">
                <p className="font-semibold mb-0.5">必須カラム</p>
                <div className="flex flex-wrap gap-1">
                  {tab.requiredCols.map(c => (
                    <span key={c} className="bg-amber-100 px-1.5 py-0.5 rounded">{c}</span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {importResult && (
            <Card className={importResult.failed === 0 ? 'border-emerald-200' : 'border-amber-200'}>
              <CardContent className="p-4 flex items-start gap-3">
                {importResult.failed === 0
                  ? <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  : <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />}
                <div className="text-xs">
                  <p className="font-semibold text-gray-800">インポート完了</p>
                  <p className="text-emerald-700 mt-0.5">成功: {importResult.success}件</p>
                  {importResult.failed > 0 && <p className="text-red-600">失敗: {importResult.failed}件</p>}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: upload + preview */}
        <div className="lg:col-span-2 space-y-3">
          {/* Drop zone */}
          {!parsed && (
            <div
              className="border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 flex flex-col items-center justify-center gap-3 p-10 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}>
              <FileText size={32} className="text-gray-300" />
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">CSVファイルをドロップ</p>
                <p className="text-xs text-gray-400 mt-0.5">またはクリックしてファイル選択</p>
              </div>
              <Button size="sm" variant="outline" className="text-xs gap-1.5" onClick={e => { e.stopPropagation(); fileInputRef.current?.click() }}>
                <Upload size={12} /> ファイル選択
              </Button>
              <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
            </div>
          )}

          {/* Parse error */}
          {parsed?.error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
              <AlertCircle size={14} className="shrink-0" />
              <span>{parsed.error}</span>
              <button onClick={handleClear} className="ml-auto underline shrink-0">クリア</button>
            </div>
          )}

          {/* Column mismatch warning */}
          {parsed && !parsed.error && missingRequired.length > 0 && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">必須カラムが見つかりません:</p>
                <p>{missingRequired.join(', ')}</p>
              </div>
              <button onClick={handleClear} className="ml-auto underline shrink-0">クリア</button>
            </div>
          )}

          {/* Preview table */}
          {parsed && !parsed.error && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs">
                    プレビュー
                    <span className="ml-2 font-normal text-gray-400">{fileName} — {parsed.rows.length}件</span>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <button onClick={handleClear} className="text-gray-400 hover:text-gray-600 transition-colors" title="クリア">
                      <Trash2 size={13} />
                    </button>
                    <Badge variant={missingRequired.length === 0 ? 'success' : 'warning'} className="text-[9px]">
                      {missingRequired.length === 0 ? `${parsed.rows.length}件 インポート可` : '列不一致'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-[11px] min-w-max">
                  <thead className="bg-slate-100 text-gray-600">
                    <tr>
                      <th className="px-2 py-1.5 text-left font-medium text-gray-400 w-8">#</th>
                      {parsed.headers.map(h => (
                        <th key={h} className={cn(
                          'px-2 py-1.5 text-left font-medium whitespace-nowrap',
                          tab.requiredCols.includes(h) ? 'text-blue-700' : 'text-gray-500'
                        )}>
                          {h}
                          {tab.requiredCols.includes(h) && <span className="text-[8px] ml-0.5 text-blue-400">必須</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows.slice(0, 10).map((row, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-2 py-1.5 text-gray-300">{i + 1}</td>
                        {parsed.headers.map(h => (
                          <td key={h} className="px-2 py-1.5 text-gray-700 whitespace-nowrap max-w-[140px] truncate">{row[h] || '—'}</td>
                        ))}
                      </tr>
                    ))}
                    {parsed.rows.length > 10 && (
                      <tr><td colSpan={parsed.headers.length + 1} className="px-2 py-1.5 text-center text-gray-400">...他 {parsed.rows.length - 10}件</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {canImport && (
            <Button
              className="w-full gap-2"
              onClick={handleImport}
              disabled={importing}>
              <Upload size={14} />
              {importing ? 'インポート中...' : `${parsed!.rows.length}件をインポート`}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
