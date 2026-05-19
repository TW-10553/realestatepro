# Phase 1 — Real Estate Management Platform

Monorepo: React 18 frontend, NestJS + Fastify backend, PostgreSQL via Prisma.

```
phase1/
├── apps/
│   ├── web/                 React 18 + Vite + Tailwind + shadcn/ui
│   └── api/                 NestJS + Fastify + Prisma
├── packages/
│   ├── db/                  Prisma schema + client + seed (@phase1/db)
│   └── types/               Shared Zod schemas + yield calculators (@phase1/types)
├── docker-compose.yml       Postgres 16 + Redis 7
├── pnpm-workspace.yaml
└── turbo.json
```

## Prerequisites

- Node.js ≥ 20 (using v24 locally is fine)
- pnpm ≥ 10
- Docker (for Postgres + Redis)

## First-time setup

```bash
# 1. Install workspace deps
pnpm install

# 2. Copy env file
cp .env.example .env

# 3. Start Postgres + Redis
docker compose up -d

# 4. Run Prisma migration and seed the 22 properties
pnpm db:migrate -- --name init
pnpm db:seed
```

The seed loads the 22 properties from the source spreadsheet
(`packages/db/prisma/seed.ts`). Each row creates a Property, an
optional Lease, and a current-month MonthlyFinancial entry.

## Running

```bash
pnpm api:dev      # http://localhost:4000/api/health
pnpm web:dev      # http://localhost:5173  (UI not yet wired to API)
```

## API endpoints

| Method | Path                                                | Description                                  |
|-------:|-----------------------------------------------------|----------------------------------------------|
| GET    | `/api/health`                                       | health probe                                 |
| GET    | `/api/properties`                                   | list (filters: status, category, location, search, take, skip) |
| GET    | `/api/properties/:id`                               | detail + leases + loans + vacancies          |
| POST   | `/api/properties`                                   | create                                       |
| PATCH  | `/api/properties/:id`                               | partial update                               |
| DELETE | `/api/properties/:id`                               | soft delete                                  |
| GET    | `/api/leases`                                       | list (filters: propertyId, status)           |
| POST/PATCH/DELETE | `/api/leases[/:id]`                      | CRUD                                         |
| GET    | `/api/monthly-financials`                           | list                                         |
| GET    | `/api/monthly-financials/property/:propertyId/year/:year` | per-year rollup (monthly + annual)     |
| POST   | `/api/monthly-financials`                           | upsert (propertyId + year + month is unique) |
| GET    | `/api/yield/portfolio?year=YYYY`                    | every property's yields + totals             |
| GET    | `/api/yield/property/:id?year=YYYY`                 | yields for one property                      |
| GET    | `/api/yield/dashboard?year=YYYY`                    | dashboard KPI summary                        |

## Calculations

All yield/NOI/CF math lives in `packages/types/src/yield.ts`
(shared, framework-agnostic, plain `number`):

| Indicator        | Formula                                            |
|------------------|----------------------------------------------------|
| Gross yield (表面) | `annualRent / acquisitionCost`                     |
| Book yield (簿価)  | `annualRent / bookValue`                           |
| NOI              | `totalIncome − operatingExpenses` (excl. debt/dep) |
| NOI yield        | `annualNOI / acquisitionCost`                      |
| Real yield (実質) | `annualNOI / acquisitionCost`                      |
| Cash flow        | `NOI − loanRepayment − loanInterest`               |
| PL               | `NOI − depreciation`                               |
| CCR              | `annualCashFlow / ownEquity`                       |
| Occupancy        | `occupiedDays / daysInPeriod`                      |

Verifies against your sheet (row 1, building `a`-1106):

```
acquisitionCost = ¥99,300,000
monthlyRent     = ¥458,000          →  annualRent = ¥5,496,000
grossYield      = 5,496,000 / 99,300,000           = 5.53% ✓
bookValue       = ¥88,141,231
bookYield       = 5,496,000 / 88,141,231           = 6.24% ✓
```

## Roadmap

| Phase | Status   | Scope                                                                |
|-------|----------|----------------------------------------------------------------------|
| **A** | ✅ done   | Monorepo, Prisma schema, seed, shared types/calculators              |
| **B** | ✅ done   | NestJS API: Properties / Leases / MonthlyFinancials / Yield modules  |
| C     | next     | Wire `apps/web` to API via TanStack Query (replaces stale Zustand mock state) |
| D     | planned  | Auth.js (RBAC + property-level ACL)                                  |
| E     | planned  | BullMQ workers (lease expiry, rent arrears, monthly close)           |
| F     | planned  | Document storage (S3/R2 presigned URLs)                              |
| G     | planned  | PDF/Excel/CSV reports, CSV import                                    |

See `docs/tech-stack-production.md` for the full production stack and `docs/architecture-flow.md` for the functional flow.
