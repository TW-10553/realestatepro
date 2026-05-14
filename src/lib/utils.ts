import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fmtJPY(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`
}

export function fmtUSD(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

export function fmtPct(value: number): string {
  return `${value.toFixed(2)}%`
}

export function fmtNum(value: number): string {
  return Math.round(value).toLocaleString('ja-JP')
}
