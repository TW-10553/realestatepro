# Production Tech Stack — Phase 2+

The target stack for the finished, production-ready product (real DB, real
backend, real auth, real storage). Phase 1 mock data and Zustand-only state
are replaced where noted.

The frontend stack is largely kept as-is — it's already well-chosen. The
backend, DB, storage, auth, and infra layers are new.

---

## 1. At a glance

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | **React 18 + Vite + TypeScript** | Already in use, fast DX |
| Styling | **Tailwind CSS + shadcn/ui + Radix** | Already in use |
| Charts / tables | **Recharts + TanStack Table** | Already in use |
| Client state | **Zustand** (UI state only) | Already in use, keep for UI |
| Server state | **TanStack Query (React Query)** | Cache, refetch, optimistic updates |
| API contract | **tRPC** *(or REST + OpenAPI)* | End-to-end TypeScript types |
| Forms / validation | **React Hook Form + Zod** | Schema shared with backend |
| Backend runtime | **Node.js 20 LTS + TypeScript** | Share types with frontend |
| Backend framework | **Fastify** *(or NestJS / Hono)* | Fast, typed, plugin ecosystem |
| ORM | **Prisma** *(or Drizzle)* | Migrations, typed queries |
| Database | **PostgreSQL 16** | ACID, decimals, JSONB, time-series ok |
| File / document storage | **S3-compatible object storage** (AWS S3 / Cloudflare R2) | Contracts, PDFs, images |
| Auth | **Auth.js (NextAuth)** or **Clerk** | Email + OAuth + roles |
| Background jobs | **BullMQ + Redis** | Lease expiry checks, alert generation, report jobs |
| Search | Postgres FTS *(or Meilisearch later)* | Property / tenant search |
| PDF / report generation | **Puppeteer** or **react-pdf** | Owner reports, monthly close |
| Email | **Resend** *(or SES)* | Notifications, owner reports |
| Logging / monitoring | **Sentry + OpenTelemetry → Grafana/Datadog** | Errors + traces |
| CI/CD | **GitHub Actions** | Lint, type-check, test, deploy |
| Deployment — frontend | **Vercel** *(or Cloudflare Pages)* | Static SPA + edge |
| Deployment — backend | **Fly.io / Railway / AWS ECS** | Long-running Node + Redis |
| Deployment — DB | **Neon / Supabase / AWS RDS** (Tokyo region) | Managed Postgres |
| Container | **Docker + docker-compose** (local dev) | Reproducible env |
| Package manager | **pnpm** | Fast, workspace-friendly |
| Monorepo | **Turborepo** *(if web + api + shared types)* | Shared `packages/types`, `packages/db` |

---

## 2. Frontend (kept from Phase 1, with additions)

```
React 18 + Vite + TypeScript
├─ UI:        Tailwind CSS + shadcn/ui + Radix UI primitives
├─ Icons:     lucide-react
├─ Routing:   react-router-dom v6
├─ Charts:    Recharts
├─ Tables:    @tanstack/react-table
├─ Forms:     React Hook Form + Zod
├─ Client state: Zustand          (UI only — sidebar, currency display, etc.)
├─ Server state: TanStack Query   (replaces Zustand for entity data)
├─ API client:   tRPC client       (or fetch + zod-generated SDK)
├─ Date / money: date-fns + Intl.NumberFormat (JPY/USD/etc.)
├─ i18n:         react-i18next     (JP primary, EN secondary)
└─ Auth client:  next-auth / clerk-react
```

**Change from Phase 1:** entity data (properties, leases, financials, …) moves
out of Zustand and into TanStack Query. Zustand keeps only UI state.

---

## 3. Backend

```
Node.js 20 LTS + TypeScript
├─ Framework:    Fastify           (HTTP server, plugins, schema validation)
├─ API style:    tRPC              (preferred — types flow to client)
│                 — or REST + OpenAPI (zod-to-openapi) if a 3rd-party client is needed
├─ ORM:          Prisma            (migrations, type-safe queries)
├─ Validation:   Zod               (shared with frontend)
├─ Auth:         Auth.js / Clerk SDK + JWT sessions
├─ Authorization: Role-based (admin / asset_manager / pm / viewer)
├─ Jobs:         BullMQ + Redis    (cron + queues)
├─ File uploads: presigned S3 URLs (multipart for large contracts)
├─ PDF reports:  Puppeteer (HTML→PDF) or react-pdf
├─ Email:        Resend / AWS SES
├─ Logging:      pino + Sentry
└─ Testing:      Vitest + Supertest + Testcontainers (real Postgres)
```

### Background job examples

| Job | Schedule | Purpose |
|---|---|---|
| `lease-expiry-scan` | daily 02:00 JST | Generate `lease_expiry` notifications |
| `rent-arrears-scan` | daily 03:00 JST | Detect missing payments → `rent_arrears` |
| `repair-due-scan` | daily | Surface upcoming inspections / warranty expiry |
| `monthly-close` | 1st of month | Roll up `MonthlyFinancial`, send owner reports |
| `fx-rate-sync` | daily | Pull USD/JPY etc. for multi-currency display |
| `import-job` | on demand | Parse uploaded CSV/Excel into staging tables |

---

## 4. Database — PostgreSQL 16

**Why Postgres:** ACID transactions for financial data, `numeric` for money
(never use float), JSONB for flexible fields, strong date/timestamp support,
mature ecosystem in Tokyo region cloud providers.

### Core tables (initial schema)

```
users                  (id, email, name, role, department, last_login)
properties             (id, name, category, location, status, country,
                        prefecture, address, structure, floor_area,
                        acquisition_cost_jpy, current_valuation,
                        loan_balance, book_value, depreciation_yearly, …)
property_tasks         (id, property_id → properties, title, due_date,
                        priority, completed)
lease_contracts        (id, property_id, tenant_name, tenant_type,
                        unit, start_date, end_date, monthly_rent,
                        security_deposit, key_money, status, …)
vacancy_records        (id, property_id, unit, vacancy_start_date,
                        offering_rent, recruiting_media[], …)
monthly_financials     (id, property_id, year, month,
                        rental_income, common_area_fee, parking_income,
                        management_fee, repair_fee, insurance_fee,
                        property_tax, loan_repayment, loan_interest,
                        depreciation_monthly, …)
                       UNIQUE (property_id, year, month)
repair_records         (id, property_id, reported_date, completed_date,
                        category, contractor, cost_estimate, cost_actual,
                        status, warranty_expiry)
property_documents     (id, property_id, name, category, file_key,
                        file_size, upload_date, uploaded_by → users)
notifications          (id, type, property_id, title, message, due_date,
                        priority, read, created_at, action_url)
audit_log              (id, user_id, entity, entity_id, action, diff, at)
fx_rates               (date, base, quote, rate)         -- daily FX
```

### Conventions

- Money columns: `numeric(18, 2)` — never `float`/`double`.
- Timestamps: `timestamptz`, store UTC, display in JST.
- Soft delete: `deleted_at timestamptz null` on entity tables.
- Audit: every mutating tRPC call writes a row to `audit_log`.
- Migrations: Prisma Migrate, checked into git.

---

## 5. Storage — documents / contracts

```
Object storage (S3 / R2)
├─ Bucket: phase1-docs-prod
├─ Layout: /properties/{propertyId}/contracts/{uuid}.pdf
│          /properties/{propertyId}/repairs/{uuid}.pdf
│          /properties/{propertyId}/inspections/{uuid}.pdf
├─ Access: presigned URLs (15-min expiry) for upload + download
├─ Encryption: SSE-S3 / SSE-KMS
└─ Lifecycle: archive to Glacier / Infrequent Access after N months
```

`property_documents.file_key` holds the object key; the URL is generated on
demand and never persisted.

---

## 6. Auth & permissions

- **Provider:** Auth.js (self-hosted) or Clerk (managed).
- **Methods:** email + magic link, Google OAuth; later SAML for enterprise.
- **Sessions:** short-lived JWT access token + refresh token (httpOnly cookie).
- **Roles** (from existing `UserRole` type):
  - `admin` — full access incl. user management
  - `asset_manager` — full property/financial access
  - `pm` — property management ops (leases, repairs, docs)
  - `viewer` — read-only

Authorization is enforced server-side per tRPC procedure (middleware), not in
the UI.

---

## 7. Deployment topology

```
                ┌──────────────────────────┐
                │  Users (browsers, JP)    │
                └──────────────┬───────────┘
                               │ HTTPS
                               ▼
                  ┌────────────────────────┐
                  │   Vercel / CF Pages    │   ← Frontend (Vite SPA)
                  │   (static + edge CDN)  │
                  └──────────────┬─────────┘
                                 │ tRPC / REST over HTTPS
                                 ▼
                  ┌────────────────────────┐
                  │  Fastify API           │   ← Backend
                  │  Fly.io / Railway      │      (Node 20, autoscale)
                  │  (ap-northeast-1)      │
                  └─────┬───────┬──────────┘
                        │       │
              ┌─────────┘       └──────────┐
              ▼                            ▼
   ┌──────────────────────┐   ┌──────────────────────────┐
   │  PostgreSQL 16       │   │  Redis (BullMQ queues +  │
   │  Neon / RDS Tokyo    │   │  cache)                  │
   │  PITR backups        │   │  Upstash / managed Redis │
   └──────────────────────┘   └──────────────────────────┘
                        │
                        ▼
   ┌──────────────────────────────────────────────────────┐
   │  S3 / Cloudflare R2  (documents, generated PDFs)     │
   └──────────────────────────────────────────────────────┘

   Worker process (BullMQ consumer) runs alongside the API container,
   handling cron jobs and queued tasks (PDF generation, imports, scans).

   Observability:  Sentry (errors) + OpenTelemetry → Grafana/Datadog (traces, logs)
```

---

## 8. Repository layout (monorepo)

```
phase1/
├─ apps/
│  ├─ web/          ← current Vite app (frontend)
│  └─ api/          ← Fastify + tRPC backend
├─ packages/
│  ├─ db/           ← Prisma schema + migrations + client
│  ├─ types/        ← shared Zod schemas + TS types (replaces src/types)
│  ├─ ui/           ← shared shadcn components (optional)
│  └─ config/       ← eslint, tsconfig, tailwind base
├─ infra/           ← Dockerfiles, terraform / pulumi (optional)
├─ turbo.json
└─ pnpm-workspace.yaml
```

`packages/types` becomes the single source of truth — both `apps/web` and
`apps/api` import the same Zod schemas. This is what replaces the current
`src/types/index.ts`.

---

## 9. Migration path from Phase 1

1. **Stand up `packages/db`** with Prisma; port `src/types` into Prisma schema.
2. **Stand up `apps/api`** with Fastify + tRPC; implement procedures that mirror
   the current Zustand store methods (`addProperty`, `updateProperty`, …).
3. **Replace `src/mock/*` imports** in stores with TanStack Query calls to the
   API. Keep `uiStore` in Zustand.
4. **Add auth** (Auth.js) and protect tRPC procedures by role.
5. **Move file fields** (`purchaseContractFile`, `leaseContractFile`, …) to
   real uploads → `property_documents` rows.
6. **Add background workers** (BullMQ) for the notification scans currently
   missing in Phase 1.
7. **Deploy** to Tokyo-region infra; cut over.

---

## 10. Cost-conscious starter (alternative)

If you want the cheapest viable production stack to start:

| Layer | Choice |
|---|---|
| Frontend | Vercel (free tier) |
| Backend + cron + worker | Fly.io ($5–10/mo small VM) |
| Database | Neon (free tier → ~$19/mo) |
| Redis | Upstash (free tier) |
| Object storage | Cloudflare R2 (no egress fees) |
| Email | Resend (free tier 3k/mo) |
| Auth | Auth.js (self-hosted, free) |
| Monitoring | Sentry (free tier) |

Total: **~$0–30/month** until traffic / data grows.

---

## 11. Things deliberately *not* chosen, and why

- **Next.js** — current app is a Vite SPA. Migrating to Next would be a
  rewrite of the routing layer for marginal benefit at this stage. Revisit
  only if SSR / SEO becomes a requirement.
- **MongoDB** — financial data wants relational integrity and decimal math.
- **GraphQL** — tRPC gives the same end-to-end typing with less ceremony when
  the client is also TypeScript and owned by the same team.
- **Microservices** — premature. A modular monolith (single `apps/api`) is
  the right size for this scope.
- **Kubernetes** — Fly.io / Railway / ECS Fargate handle this workload with
  far less operational overhead.
