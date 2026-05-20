import { useEffect, useState } from 'react'
import { Search, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api'

/**
 * Header now surfaces the live USD/JPY rate (derived from any USD-denominated
 * property in the portfolio) instead of the old 円/ドル/両方 display-toggle.
 * The rate matters because all overseas (NY) properties are entered in USD
 * and converted to JPY for portfolio aggregation.
 */
export function Header({ title }: { title: string }) {
  const [rate, setRate] = useState<number | null>(null)

  useEffect(() => {
    api.portfolio()
      .then((p) => {
        const usd = p.items.find((i) => i.localCurrency === 'USD')
        setRate(usd ? usd.exchangeRate : null)
      })
      .catch(() => setRate(null))
  }, [])

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center px-5 gap-4 shrink-0">
      <h1 className="text-sm font-semibold text-gray-800 flex-1 truncate">{title}</h1>

      <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 w-52">
        <Search size={13} className="text-gray-400 shrink-0" />
        <span className="text-xs text-gray-400">検索...</span>
      </div>

      {/* Live FX rate — only USD properties (NY) need conversion */}
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-md px-3 py-1.5">
        <TrendingUp size={13} className="text-blue-600" />
        <span className="text-[11px] text-blue-700 font-medium">USD/JPY</span>
        <span className="text-xs text-blue-900 font-bold tabular-nums">
          {rate != null ? `¥${rate.toFixed(2)}` : '—'}
        </span>
      </div>

      <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
        管
      </div>
    </header>
  )
}
