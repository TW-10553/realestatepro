/**
 * Tiny .env loader. The monorepo keeps a single .env at the repo root,
 * so the API and DB packages both read from there at startup.
 *
 * No external dependency — we don't need full dotenv semantics; just
 * `KEY=value` and `KEY="value"` lines with optional comments.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function findEnvFile(): string | null {
  // Walk up from cwd looking for a .env (handles both `pnpm api:dev`
  // from repo root and `nest start` from apps/api).
  let dir = process.cwd()
  for (let i = 0; i < 5; i++) {
    const candidate = resolve(dir, '.env')
    if (existsSync(candidate)) return candidate
    const parent = resolve(dir, '..')
    if (parent === dir) break
    dir = parent
  }
  return null
}

export function loadEnv(): void {
  const file = findEnvFile()
  if (!file) return

  const content = readFileSync(file, 'utf8')
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = val
    }
  }
}
