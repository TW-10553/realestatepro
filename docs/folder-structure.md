# Phase 1 — Folder Structure & File Reference

```
phase1/
├── public/                        Static assets (favicon, etc.)
├── src/
│   ├── main.tsx                   App entry point — mounts React, wraps with router
│   ├── App.tsx                    Root component — renders <AppRoutes />
│   ├── index.css                  Global Tailwind base styles
│   │
│   ├── routes/
│   │   └── index.tsx              All URL routes mapped to page components
│   │                              (dashboard, properties, revenue, leases, …)
│   │
│   ├── types/
│   │   └── index.ts               ALL shared TypeScript types & interfaces
│   │                              Property, LeaseContract, MonthlyFinancial,
│   │                              RepairRecord, PropertyDocument, AppNotification,
│   │                              VacancyRecord, enums (PropertyCategory, Status…)
│   │
│   ├── store/                     Zustand global state — one file per domain
│   │   ├── propertyStore.ts       Properties list — add / update / delete
│   │   ├── financialStore.ts      Monthly financials — add / update / query by property
│   │   ├── leaseStore.ts          Lease contracts — add / update / filter
│   │   ├── repairStore.ts         Repair records — add / update / filter
│   │   ├── documentStore.ts       Property documents — add / filter
│   │   ├── vacancyStore.ts        Vacancy records — add / update / filter
│   │   ├── notificationStore.ts   App notifications — mark read / filter
│   │   └── uiStore.ts             UI state (sidebar open, currency display mode)
│   │
│   ├── pages/                     One file per route — the main screens
│   │   ├── DashboardPage.tsx      Overview KPIs, portfolio pie chart, recent alerts
│   │   ├── PropertiesPage.tsx     Property list with search, filters, card grid
│   │   ├── PropertyDetailPage.tsx Property detail — tabs: 物件概要 / 購入情報 /
│   │   │                          収益・財務 / 賃貸契約 / 空室管理 / 修繕履歴 /
│   │   │                          ドキュメント. Also handles new/edit/delete.
│   │   ├── RevenuePage.tsx        Monthly revenue entry & P/L per property
│   │   ├── LeasesPage.tsx         All leases — expiry alerts, rent summary
│   │   ├── VacanciesPage.tsx      Vacancy tracking — days vacant, recruiting media
│   │   ├── RepairsPage.tsx        Repair log — status board, cost summary
│   │   ├── DocumentsPage.tsx      Document library per property
│   │   ├── AnalyticsPage.tsx      Portfolio analytics — yield, LTV, CF charts
│   │   ├── ReportsPage.tsx        Exportable summary reports
│   │   ├── ImportPage.tsx         CSV bulk import — properties, leases, financials,
│   │   │                          repairs (with column mapping & validation)
│   │   ├── NotificationsPage.tsx  Notification inbox — lease expiry, rent arrears, etc.
│   │   └── SettingsPage.tsx       App settings — currency display, user info
│   │
│   ├── layouts/
│   │   ├── MainLayout.tsx         Shell — Sidebar + Header + <Outlet /> content area
│   │   ├── Sidebar.tsx            Navigation links (active route highlight)
│   │   └── Header.tsx             Top bar — page title, notification bell, user avatar
│   │
│   ├── components/
│   │   ├── layout/                Duplicate layout files (legacy, not in active route)
│   │   └── ui/                    Reusable UI primitives (shadcn/ui wrappers)
│   │       ├── badge.tsx          Status badges — success / warning / destructive
│   │       ├── button.tsx         Button variants
│   │       ├── card.tsx           Card, CardHeader, CardContent, CardTitle
│   │       ├── dialog.tsx         Modal dialog
│   │       ├── input.tsx          Text input
│   │       ├── label.tsx          Form label
│   │       ├── progress.tsx       Progress bar
│   │       ├── select.tsx         Dropdown select
│   │       ├── separator.tsx      Horizontal divider
│   │       ├── tabs.tsx           Tab wrapper
│   │       └── textarea.tsx       Multi-line text input
│   │
│   ├── mock/                      In-memory seed data (replaces a database for Phase 1)
│   │   ├── index.ts               Re-exports all mock datasets
│   │   ├── properties.ts          5 sample properties (JP domestic + Bangkok overseas)
│   │   ├── financials.ts          Monthly income/expense records per property
│   │   ├── leases.ts              Sample lease contracts per property
│   │   ├── repairs.ts             Sample repair records
│   │   ├── documents.ts           Sample document metadata
│   │   ├── vacancies.ts           Sample vacancy records
│   │   └── notifications.ts       Sample alert notifications
│   │
│   ├── utils/
│   │   ├── formatters.ts          Number/date formatting helpers
│   │   │                          fmtJPY(), fmtCurrency(), fmtDate(), fmtPct()
│   │   ├── calculators.ts         NOI / CF / income / opex calculation functions
│   │   │                          calcMonthlyNOI(), calcMonthlyCF(), etc.
│   │   └── cn.ts                  Tailwind class merge utility (clsx + tailwind-merge)
│   │
│   ├── context/                   (Legacy React context — superseded by Zustand stores)
│   │   ├── CurrencyContext.tsx    Old currency toggle context
│   │   └── PropertiesContext.tsx  Old properties context
│   │
│   ├── data/
│   │   └── dummy.ts               Legacy dummy data (not used in active pages)
│   │
│   └── lib/
│       └── utils.ts               Alias of cn utility (legacy path)
│
├── docs/
│   └── folder-structure.md        This file
│
├── index.html                     Vite HTML entry (mounts #root)
├── package.json                   Dependencies & scripts (dev / build / preview)
├── vite.config.ts                 Vite + React + path alias (@/ → src/)
├── tailwind.config.js             Tailwind theme (colors, fonts)
└── tsconfig.json                  TypeScript config (strict mode, path aliases)
```

---

## Key Data Flow

```
Mock Data (src/mock/)
      ↓  loaded at startup
Zustand Stores (src/store/)
      ↓  read via hooks (usePropertyStore, etc.)
Page Components (src/pages/)
      ↓  format numbers via
Utils (src/utils/formatters.ts, calculators.ts)
```

## Active vs Legacy Files

| File | Status |
|------|--------|
| `src/pages/*Page.tsx` | ✅ Active — wired in routes |
| `src/pages/Analytics.tsx` | ⚠️ Legacy — replaced by AnalyticsPage.tsx |
| `src/pages/Dashboard.tsx` | ⚠️ Legacy — replaced by DashboardPage.tsx |
| `src/pages/PropertyDetail.tsx` | ⚠️ Legacy — replaced by PropertyDetailPage.tsx |
| `src/pages/Revenue.tsx` | ⚠️ Legacy — replaced by RevenuePage.tsx |
| `src/pages/Upload.tsx` | ⚠️ Legacy — replaced by ImportPage.tsx |
| `src/context/` | ⚠️ Legacy — replaced by Zustand stores |
| `src/components/layout/` | ⚠️ Legacy — replaced by src/layouts/ |
| `src/data/dummy.ts` | ⚠️ Legacy — replaced by src/mock/ |

## Property Parameters (物件マスタ)

Defined in `src/types/index.ts` → `Property` interface:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | 物件ID（システム自動生成） |
| `name` | string | 物件名 |
| `roomNumber` | string? | 部屋番号 |
| `category` | PropertyCategory | 物件種別（区分マンション/一棟マンション/戸建/店舗/事務所/ホテルコンド/社員寮） |
| `status` | PropertyStatus | ステータス（保有中/空室あり/売却済/改修中/購入予定/検討中） |
| `location` | PropertyLocation | 国内 / 海外 |
| `country` | string | 国・地域 |
| `prefecture` | string | 都道府県 |
| `address` | string | 所在地 |
| `structure` | PropertyStructure? | 構造（RC/SRC/木造/鉄骨/軽量鉄骨） |
| `floorArea` | number | 専有面積（㎡） |
| `landArea` | number? | 土地面積（㎡） |
| `constructionDate` | string | 築年月 |
| `rightsType` | RightsType? | 権利形態（所有権/借地権/定期借地権） |
| `managementType` | ManagementType? | 管理形態（自主管理/管理委託/ホテル管理/サブリース） |
| `managementCompany` | string | 管理会社名 |
| `personInCharge` | string? | 社内担当者 |
| `localCurrency` | CurrencyCode | 現地通貨（JPY/USD/AUD/THB/EUR/SGD） |
| `exchangeRate` | number | 為替レート |
| `acquisitionCostLocal` | number | 取得総額（現地通貨） |
| `acquisitionCostJPY` | number | 取得総額（円） |
| `currentValuation` | number | 現在評価額（円） |
| `loanBalance` | number | ローン残高（円） |
| `bookValue` | number | 帳簿価額（円） |
| `depreciationYearly` | number | 年間減価償却費（円） |
