/**
 * Helpers for converting Prisma Decimal ↔ number at the API boundary.
 * Money is stored as Decimal(18,2); the wire format is plain number (JPY).
 */
import { Prisma } from '@phase1/db'

export const dec = (n: number | null | undefined): Prisma.Decimal | undefined =>
  n === null || n === undefined ? undefined : new Prisma.Decimal(n)

export const num = (d: Prisma.Decimal | null | undefined): number | null =>
  d === null || d === undefined ? null : Number(d)

/**
 * Recursively walk an object and convert any Prisma.Decimal to number
 * and Date to ISO string. Return type is `any` so Prisma's internal types
 * don't bleed into service method signatures (would trigger TS2742).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serialize(input: any): any {
  if (input === null || input === undefined) return input
  if (input instanceof Prisma.Decimal) return Number(input)
  if (input instanceof Date) return input.toISOString()
  if (Array.isArray(input)) return input.map(serialize)
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = serialize(v)
    }
    return out
  }
  return input
}
