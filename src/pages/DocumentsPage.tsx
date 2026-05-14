import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Upload, FolderOpen, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDocumentStore } from '@/store/documentStore'
import { usePropertyStore } from '@/store/propertyStore'
import { fmtDate } from '@/utils/formatters'
import { DocumentCategory } from '@/types'
import { cn } from '@/utils/cn'

const CATEGORIES: (DocumentCategory | 'all')[] = [
  'all', '売買契約書', '登記事項証明書', '賃貸借契約書', '修繕報告書', '決算書', '保険証券', '点検報告書', 'その他'
]

const CAT_COLOR: Record<string, string> = {
  '売買契約書': 'text-blue-700',
  '登記事項証明書': 'text-violet-700',
  '賃貸借契約書': 'text-emerald-700',
  '修繕報告書': 'text-orange-700',
  '決算書': 'text-red-700',
  '保険証券': 'text-amber-700',
  '点検報告書': 'text-teal-700',
}

export default function DocumentsPage() {
  const navigate = useNavigate()
  const { documents } = useDocumentStore()
  const { properties } = usePropertyStore()
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState<DocumentCategory | 'all'>('all')
  const [propFilter, setPropFilter] = useState<string>('all')

  const propertyMap = useMemo(() => Object.fromEntries(properties.map(p => [p.id, p])), [properties])

  const filtered = useMemo(() => {
    return documents.filter(d => {
      if (catFilter !== 'all' && d.category !== catFilter) return false
      if (propFilter !== 'all' && d.propertyId !== propFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const p = propertyMap[d.propertyId]
        return d.name.toLowerCase().includes(q) || (p?.name ?? '').toLowerCase().includes(q)
      }
      return true
    }).sort((a, b) => b.uploadDate.localeCompare(a.uploadDate))
  }, [documents, catFilter, propFilter, search, propertyMap])

  // Group by property
  const byProperty = useMemo(() => {
    const map: Record<string, typeof filtered> = {}
    filtered.forEach(d => {
      if (!map[d.propertyId]) map[d.propertyId] = []
      map[d.propertyId].push(d)
    })
    return map
  }, [filtered])

  const groupedEntries = propFilter !== 'all'
    ? Object.entries(byProperty)
    : Object.entries(byProperty)

  return (
    <div className="space-y-4">
      {/* Header actions */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2 items-center flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input placeholder="ファイル名・物件検索..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 w-52 text-xs" />
          </div>
          <select
            value={propFilter}
            onChange={e => setPropFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-gray-200 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
            <option value="all">全物件</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <Button size="sm" className="gap-1.5">
          <Upload size={13} /> ファイルアップロード
        </Button>
      </div>

      {/* Category filter */}
      <div className="flex gap-1.5 flex-wrap">
        {CATEGORIES.map(c => (
          <button key={c}
            onClick={() => setCatFilter(c)}
            className={cn('px-2.5 py-1 rounded text-xs font-medium border transition-colors',
              catFilter === c ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
            )}>
            {c === 'all' ? '全カテゴリ' : c}
          </button>
        ))}
      </div>

      {/* Summary */}
      <p className="text-xs text-gray-500">{filtered.length}件のドキュメント</p>

      {/* Document groups */}
      {groupedEntries.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <p className="text-sm text-gray-400">条件に一致するドキュメントがありません</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedEntries.map(([propertyId, docs]) => {
            const prop = propertyMap[propertyId]
            return (
              <Card key={propertyId}>
                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center gap-2">
                    <FolderOpen size={14} className="text-blue-600" />
                    <CardTitle className="text-sm cursor-pointer hover:text-blue-600" onClick={() => navigate(`/properties/${propertyId}`)}>
                      {prop?.name ?? '不明な物件'}
                    </CardTitle>
                    <span className="text-[10px] text-gray-400">{docs.length}件</span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 border-t border-b border-gray-100">
                      <tr>
                        {['ファイル名','カテゴリ','サイズ','アップロード日','アップロード者'].map(h => (
                          <th key={h} className="px-4 py-2 text-left text-gray-500 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {docs.map((d, i) => (
                        <tr key={d.id}
                          className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50', 'hover:bg-blue-50 cursor-pointer')}
                          onClick={() => {}}>
                          <td className="px-4 py-2">
                            <div className="flex items-center gap-2">
                              <FileText size={12} className={CAT_COLOR[d.category] ?? 'text-gray-500'} />
                              <span className="font-medium text-blue-700 hover:underline">{d.name}</span>
                            </div>
                            {d.description && <p className="text-[10px] text-gray-400 ml-5">{d.description}</p>}
                          </td>
                          <td className="px-4 py-2">
                            <Badge variant="outline" className="text-[9px]">{d.category}</Badge>
                          </td>
                          <td className="px-4 py-2 text-gray-500">{d.fileSize}</td>
                          <td className="px-4 py-2 text-gray-500">{fmtDate(d.uploadDate)}</td>
                          <td className="px-4 py-2 text-gray-500">{d.uploadedBy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
