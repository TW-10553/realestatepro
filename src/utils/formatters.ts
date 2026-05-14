import { CurrencyCode } from '../types'

export function fmtJPY(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`
}

export function fmtUSD(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

export function fmtCurrency(value: number, code: CurrencyCode): string {
  switch (code) {
    case 'USD': return `$${Math.round(value).toLocaleString('en-US')}`
    case 'AUD': return `A$${Math.round(value).toLocaleString('en-AU')}`
    case 'THB': return `฿${Math.round(value).toLocaleString('th-TH')}`
    case 'EUR': return `€${Math.round(value).toLocaleString('de-DE')}`
    case 'SGD': return `S$${Math.round(value).toLocaleString('en-SG')}`
    default:    return fmtJPY(value)
  }
}

export function fmtPct(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`
}

export function fmtNum(value: number): string {
  return Math.round(value).toLocaleString('ja-JP')
}

export function fmtM(value: number): string {
  return `${(value / 1_000_000).toFixed(1)}M`
}

export function fmtDate(dateStr: string): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function fmtYearMonth(year: number, month: number): string {
  return `${year}年${month}月`
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}
