# Terminal Run Commands

Quick reference for every command you'll need. Run all commands from the repo root (`/home/tw10553/phase1`) unless noted.

---

## 1. First-time setup (run once)

```bash
# Install all workspace deps (web + api + db + types)
pnpm install

# Copy env template
cp .env.example .env

# Start Postgres 16 + Redis 7 in Docker
docker compose up -d

# Generate the Prisma client
pnpm db:generate

# Create the database schema (interactive — name the migration "init")
pnpm db:migrate -- --name init

# Seed the 22 properties from the spreadsheet
pnpm db:seed
```

---

## 2. Day-to-day development

```bash
# Run the API only          → http://localhost:4000/api
pnpm api:dev

# Run the web frontend only  → http://localhost:5173
pnpm web:dev

# Run BOTH in parallel
pnpm dev
```

---

## 3. Database

```bash
pnpm db:generate         # regenerate Prisma client after schema.prisma edits
pnpm db:migrate          # create + apply a new migration
pnpm db:seed             # re-run the seed (idempotent — uses upsert)
pnpm db:reset            # ⚠ drop + recreate + re-seed (destroys data)
pnpm --filter @phase1/db prisma:studio   # open Prisma Studio (DB browser)
```

### Inspect Postgres directly

```bash
# psql shell
docker compose exec postgres psql -U phase1 -d phase1

# One-shot query
docker compose exec postgres psql -U phase1 -d phase1 -c "SELECT \"buildingCode\", \"roomNumber\", \"acquisitionCostJpy\" FROM properties ORDER BY \"buildingCode\";"
```

---

## 4. Build / type-check / lint

```bash
pnpm typecheck           # tsc --noEmit across all packages
pnpm build               # production build (turbo)
pnpm lint                # ESLint across packages that define it
```

---

## 5. Docker (Postgres + Redis)

```bash
docker compose up -d         # start in background
docker compose ps            # status
docker compose logs -f       # tail logs
docker compose stop          # stop containers, keep data
docker compose down          # stop + remove containers, keep volumes
docker compose down -v       # ⚠ also delete volumes (wipes DB)
```

---

## 6. Smoke-test the API

After `pnpm api:dev` is running:

```bash
# Health
curl http://localhost:4000/api/health

# List all properties
curl http://localhost:4000/api/properties | jq

# Get one property (replace ID from the list above)
curl http://localhost:4000/api/properties/<ID> | jq

# Portfolio-wide yields (the key calculation endpoint)
curl http://localhost:4000/api/yield/portfolio | jq

# Per-property yield
curl http://localhost:4000/api/yield/property/<ID> | jq

# Dashboard KPI summary
curl http://localhost:4000/api/yield/dashboard | jq

# List leases for a property
curl "http://localhost:4000/api/leases?propertyId=<ID>" | jq

# Monthly financials for a property in 2026
curl http://localhost:4000/api/monthly-financials/property/<ID>/year/2026 | jq
```

---

## 7. Reset everything (nuclear option)

```bash
docker compose down -v       # wipe DB volume
rm -rf node_modules apps/*/node_modules packages/*/node_modules
pnpm install
docker compose up -d
pnpm db:migrate -- --name init
pnpm db:seed
```

---

## 8. Useful one-liners

```bash
# Tail API logs while it runs in the foreground
pnpm api:dev

# Confirm seed worked — should print 22
docker compose exec postgres psql -U phase1 -d phase1 -tAc "SELECT COUNT(*) FROM properties;"

# See the gross-yield % for every property (should match your spreadsheet)
curl -s http://localhost:4000/api/yield/portfolio \
  | jq '.items[] | {bld: .buildingCode, room: .roomNumber, gross: (.grossYield * 100 | tostring + "%")}'
```

---

## Ports

| Service   | Port  | URL                              |
|-----------|-------|----------------------------------|
| Web (Vite)| 5173  | http://localhost:5173            |
| API       | 4000  | http://localhost:4000/api        |
| Postgres  | 5432  | `postgresql://phase1:phase1@localhost:5432/phase1` |
| Redis     | 6379  | `redis://localhost:6379`         |
