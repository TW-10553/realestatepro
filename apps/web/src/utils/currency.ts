/**
 * Currency formatting + USD→JPY conversion.
 *
 * Rule per project skills.md: properties located in New York are entered
 * & stored in USD; the rest of the portfolio is JPY-native. The portfolio
 * still aggregates in JPY, so callers can use `toJpy()` to normalize
 * any local-currency figure for totalling.
 */

export function fmtJpy(value: number | null | undefined): string {
  return value == null ? '—' : `¥${Math.round(value).toLocaleString('ja-JP')}`
}

export function fmtUsd(value: number | null | undefined): string {
  return value == null ? '—' : `$${Math.round(value).toLocaleString('en-US')}`
}

export function fmtLocal(value: number | null | undefined, currency: string): string {
  if (value == null) return '—'
  return currency === 'USD' ? fmtUsd(value) : fmtJpy(value)
}

export function isNewYork(prefecture: string | null | undefined, country: string | null | undefined): boolean {
  if (!prefecture && !country) return false
  const pref = (prefecture ?? '').toLowerCase()
  const cty  = (country    ?? '').toLowerCase()
  return pref.includes('new york') || (cty === 'usa' && pref.includes('ny'))
}

export function toJpy(amount: number, currency: string, exchangeRate: number): number {
  return currency === 'JPY' ? amount : amount * exchangeRate
}
