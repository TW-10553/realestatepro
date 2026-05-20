# Backend Operations Guide

One-page reference for Docker, Postgres, Prisma, the NestJS API, and the Vite dev proxy that ties them together. If something on the backend isn't working, this is the page to consult.

---

## 1. Architecture at a glance

```
┌──────────────────────────────────────────────────────────────────┐
│                     Browser (http://localhost:5173)              │
│                                                                  │
│   React app  ──fetch('/api/...')──┐                              │
└────────────────────────────────────┼─────────────────────────────┘
                                     │  (same origin, no CORS)
                                     ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Vite dev server (port 5173)                    │
│   server.proxy['/api'] → http://127.0.0.1:4000                   │
└────────────────────────────────────┬─────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────┐
│                  NestJS API (port 4000, /api prefix)             │
│   Modules: properties, leases, monthly-financials, yield, health │
│   Prisma client ──────────────┐                                  │
└───────────────────────────────┼──────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│      Docker container: postgres:16 (host port 5432)              │
│      Docker container: redis:7      (host port 6379)             │
└──────────────────────────────────────────────────────────────────┘
```

The Vite proxy is the **only** reason the browser can talk to the API on this network. Direct `http://localhost:4000` calls from the browser go through the corporate HTTP proxy and fail with `TypeError: Failed to fetch`.

---

## 2. Port map

| Port | Service          | URL                          | Purpose                    |
|-----:|------------------|------------------------------|----------------------------|
| 5173 | Vite (web)       | http://localhost:5173        | React UI + `/api` proxy    |
| 4000 | NestJS API       | http://localhost:4000/api    | Backend REST endpoints     |
| 5432 | Postgres         | `postgresql://phase1:phase1@localhost:5432/phase1` | Database (in Docker) |
| 6379 | Redis            | `redis://localhost:6379`     | Queue/cache (in Docker)    |
| 5555 | Prisma Studio    | http://localhost:5555        | DB browser GUI             |

---

## 3. Docker — what runs in containers, what doesn't

**In Docker:** Postgres 16 + Redis 7 only. Defined in [docker-compose.yml](../docker-compose.yml).

**Not in Docker (yet):** the API and Web dev servers run directly on the host via `pnpm`. This is intentional for Phase 1/2 — fast restart, native debugger access.

### Daily Docker commands

```bash
docker compose up -d            # start Postgres + Redis in background
docker compose ps               # status of both containers
docker compose logs -f postgres # tail Postgres logs
docker compose stop             # stop containers, keep data
docker compose down             # stop + remove containers, keep volumes
docker compose down -v          # ⚠ also delete data volume (wipes DB)
```

### When Docker breaks

| Symptom | Fix |
|---|---|
| `permission denied while trying to connect to the docker API` | Add user to docker group: `sudo usermod -aG docker $USER`, then log out + back in |
| `port 5432 already in use` | A host Postgres is running: `sudo systemctl stop postgresql` |
| API can't connect to Postgres | `docker compose ps` — make sure `postgres` shows status `Up`. Then `docker compose logs postgres` to see why |
| Containers running but DB empty | You haven't migrated yet → see §5 |

---

## 4. The full local stack: cold start to running

```bash
# (one time) install deps + start Docker + create schema + seed
pnpm install
docker compose up -d
pnpm db:generate
pnpm --filter @phase1/db exec prisma migrate deploy   # apply schema
pnpm db:seed                                          # insert 5 properties

# (every day) start API + Web together
pnpm dev
# → http://localhost:5173  (open this; the rest happens internally)
```

After `pnpm dev`, you should see in the terminal:
- `API ready at http://localhost:4000/api`
- `VITE v5.x ready in ... ms` and `Local: http://localhost:5173/`

---

## 5. Prisma — schema, migrations, client

The Prisma schema is the source of truth for both the DB and the TypeScript types used in the API.

| Command                  | When to use                                                |
|--------------------------|------------------------------------------------------------|
| `pnpm db:generate`       | After editing `schema.prisma` (regenerates TS client)      |
| `pnpm db:migrate`        | Create + apply a new migration (interactive, names it)     |
| `pnpm db:seed`           | Re-run [prisma/seed.ts](../packages/db/prisma/seed.ts) (idempotent — uses upsert) |
| `pnpm db:reset`          | ⚠ Drop + recreate + re-seed (destroys all data)            |
| `prisma migrate deploy`  | Apply existing migrations non-interactively (CI / cold start) |

### When you see "Prisma Client Error: Unable to run script" in Studio

That means **the database has no tables yet**. Fix:

```bash
DATABASE_URL='postgresql://phase1:phase1@localhost:5432/phase1?schema=public' \
  pnpm --filter @phase1/db exec prisma migrate deploy
pnpm db:seed
```

Then refresh Prisma Studio.

---

## 6. Browse the DB three ways

### A. Prisma Studio (visual, recommended)

```bash
pnpm --filter @phase1/db prisma:studio
# opens http://localhost:5555
```

### B. psql shell (full SQL)

```bash
docker compose exec postgres psql -U phase1 -d phase1
```

Inside psql:

```sql
\dt                                          -- list tables
\d properties                                -- describe properties table
SELECT "buildingCode", "prefecture", "localCurrency",
       "acquisitionCostLocal", "acquisitionCostJpy"
FROM properties ORDER BY "buildingCode";
\q                                           -- quit
```

### C. One-shot query

```bash
docker compose exec postgres psql -U phase1 -d phase1 \
  -c 'SELECT "buildingCode", "name", "localCurrency", "acquisitionCostJpy" FROM properties;'
```

---

## 7. NestJS API — endpoints

Base URL via Vite proxy: `http://localhost:5173/api` (browser)
Direct (curl-only): `http://localhost:4000/api`

| Method | Path                                                | Purpose                          |
|-------:|-----------------------------------------------------|----------------------------------|
| GET    | `/api/health`                                       | Liveness check                   |
| GET    | `/api/properties`                                   | List properties (filter/paginate)|
| GET    | `/api/properties/:id`                               | Single property + leases + loans |
| POST   | `/api/properties`                                   | Create property                  |
| PATCH  | `/api/properties/:id`                               | Update property                  |
| DELETE | `/api/properties/:id`                               | Soft delete                      |
| GET    | `/api/leases`                                       | List leases                      |
| GET    | `/api/leases/:id`                                   | Single lease                     |
| POST   | `/api/leases`                                       | Create lease                     |
| PATCH  | `/api/leases/:id`                                   | Update lease                     |
| DELETE | `/api/leases/:id`                                   | Soft delete                      |
| GET    | `/api/monthly-financials`                           | List monthly rollups             |
| GET    | `/api/monthly-financials/property/:propertyId/year/:year` | Year's monthly rows for a property |
| POST   | `/api/monthly-financials`                           | Insert/upsert monthly row        |
| DELETE | `/api/monthly-financials/:id`                       | Delete row                       |
| GET    | `/api/yield/portfolio`                              | Portfolio-wide yield rows        |
| GET    | `/api/yield/dashboard`                              | KPI summary for dashboard        |
| GET    | `/api/yield/property/:id`                           | Single property yield breakdown  |

### Smoke-test API calls

```bash
curl --noproxy '*' http://localhost:4000/api/health
curl --noproxy '*' http://localhost:4000/api/properties        | jq
curl --noproxy '*' http://localhost:4000/api/yield/portfolio   | jq
curl --noproxy '*' http://localhost:4000/api/yield/dashboard   | jq
```

`--noproxy '*'` is required when curl-testing because the host has a corporate `HTTP_PROXY` env set. The browser doesn't need this — Vite's proxy handles it.

---

## 8. The Vite ↔ API connection — how it really works

**[apps/web/vite.config.ts](../apps/web/vite.config.ts):**

```ts
server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:4000',
      changeOrigin: true,
    },
  },
}
```

**[apps/web/src/lib/api.ts](../apps/web/src/lib/api.ts):**

```ts
const API_URL = import.meta.env.VITE_API_URL ?? '/api'
// requests are made to `${API_URL}/health`, etc — relative.
```

What happens when the browser does `fetch('/api/yield/portfolio')`:

1. Browser sees a relative URL → resolves it against page origin (`http://localhost:5173`).
2. Request goes to Vite on 5173.
3. Vite matches `/api` against its proxy table and forwards to `http://127.0.0.1:4000/api/yield/portfolio`.
4. NestJS handles it, queries Postgres via Prisma, returns JSON.
5. Vite pipes the response back to the browser.

The browser **never** makes a direct request to port 4000 → the corporate HTTP proxy is never involved → no `Failed to fetch`.

### When to override `VITE_API_URL`

Only if you're hitting the API from a non-browser client (e.g. a mobile dev build, an external Postman setup, a different host). Then set:

```bash
# .env at repo root
VITE_API_URL="http://localhost:4000/api"
```

…and accept that requests may be subject to your network's HTTP proxy.

---

## 9. Common errors → causes → fixes

| Error                                                | Likely cause                                       | Fix                                                  |
|------------------------------------------------------|----------------------------------------------------|------------------------------------------------------|
| `TypeError: Failed to fetch` in browser              | Vite proxy missing/misconfigured, or API not running | §8 + §10 (port 4000 free + 1 API)                  |
| `Error: listen EADDRINUSE: address already in use 0.0.0.0:4000` | Orphan `node dist/main` from a prior `api:dev` | `fuser -k 4000/tcp`                          |
| Prisma Studio: "Unable to run script"                | DB schema not applied                              | `prisma migrate deploy` + `pnpm db:seed`            |
| `Environment variable not found: DATABASE_URL`       | Running Prisma CLI without exporting `.env`        | Prefix command with `DATABASE_URL='...'`             |
| Portfolio table shows `—` for everything             | DB connected but empty                             | `pnpm db:seed`                                       |
| Studio shows "no rows" but psql shows rows           | Studio cached schema, was opened before migrate    | Restart Studio (`fuser -k 5555/tcp` + `pnpm --filter @phase1/db prisma:studio`) |
| API logs Prisma errors mentioning missing columns    | Schema edited but client not regenerated           | `pnpm db:generate`                                   |
| Container shown `Exit (1)` in `docker compose ps`    | Postgres failed boot (often after `down -v` race)  | `docker compose up -d` again; check `logs postgres`  |

---

## 10. Zombie-process cleanup (port held but no visible process)

The NestJS CLI watcher spawns a long-running grandchild (`node dist/main`) that survives parent kills. If `pnpm api:dev` says `EADDRINUSE`, do:

```bash
fuser -k 4000/tcp 2>/dev/null   # force-kill whoever holds 4000
pkill -9 -f "nest start --watch"
pkill -9 -f "pnpm api:dev"
# verify
ss -tln | grep :4000 || echo "port 4000 free"
```

Then start fresh:

```bash
pnpm api:dev
```

Same pattern works for Vite (port 5173) and Studio (port 5555).

---

## 11. Resetting to a known-good state

If everything is wedged and you don't care about local data:

```bash
docker compose down -v          # wipe Postgres volume
pkill -9 -f "nest|vite|prisma"  # kill all dev servers
docker compose up -d
pnpm db:generate
pnpm --filter @phase1/db exec prisma migrate deploy
pnpm db:seed
pnpm dev
```

After this you have a fresh DB with the 5 curated properties and both servers running.
