# Architecture Flow — Phase 1

Functional / user-flow view of the real estate management app. This is the
business flow between modules, not the code-layer architecture.

For the technical/code architecture (routes, stores, mock data, types, utils)
see the project charter in memory.

---

## 1. Top-level flow

```
                          ┌──────────────────┐
                          │   USER LOGIN     │
                          │  (PM / Investor) │
                          └────────┬─────────┘
                                   ▼
                          ┌──────────────────┐
                          │    DASHBOARD     │  ← portfolio KPIs, alerts,
                          │  (entry screen)  │     upcoming actions
                          └────────┬─────────┘
                                   │ drill in
                                   ▼
                  ┌────────────────────────────────┐
                  │      物件管理 / PROPERTIES      │  ← the core entity
                  │  list  →  PropertyDetail       │     everything links to
                  └────────────────┬───────────────┘
                                   │
        ┌──────────────┬───────────┼───────────┬──────────────┬───────────┐
        ▼              ▼           ▼           ▼              ▼           ▼
   ┌─────────┐   ┌──────────┐ ┌─────────┐ ┌─────────┐  ┌──────────┐ ┌─────────┐
   │ LEASES  │   │VACANCIES │ │REPAIRS  │ │REVENUE  │  │DOCUMENTS │ │  TASKS  │
   │ 契約    │   │ 空室募集 │ │ 修繕    │ │ 収益    │  │ 書類     │ │ TO-DO   │
   └────┬────┘   └────┬─────┘ └────┬────┘ └────┬────┘  └──────────┘ └─────────┘
        │             │            │           │
        │ rent in     │ becomes    │ expense   │ aggregates income & expenses
        │ ───────────►│ a lease    │ out       │ per property / month
        │             │            │           │
        ▼             ▼            ▼           ▼
   ┌─────────────────────────────────────────────────┐
   │              ANALYTICS / 収益分析                │  ← NOI, CF, PL,
   │  cross-property KPIs, trends, yield charts      │     Net Yield
   └────────────────────────┬────────────────────────┘
                            │
                            ▼
                  ┌────────────────────┐
                  │   REPORTS / 出力    │  ← export, monthly close,
                  │  (PDF / CSV / 印刷) │     owner reports
                  └────────────────────┘

   ┌─────────────────────────────────────────────────────────────────┐
   │  NOTIFICATIONS  ← lease expiry, rent arrears, repair due,       │
   │   通知センター     inspection due, loan payment, insurance       │
   │                  (auto-derived from the modules above)          │
   └─────────────────────────────────────────────────────────────────┘

   ┌─────────────────────────────────────────────────────────────────┐
   │  IMPORT  →  bulk CSV/Excel in       SETTINGS  →  currency, user │
   └─────────────────────────────────────────────────────────────────┘
```

---

## 2. Lifecycle flow — how a single property moves through the system

```
   購入検討            取得             運用                           売却
  ──────────────────────────────────────────────────────────────────────►
   検討中  ──► 購入予定 ──► 保有中 ─┬─► 空室あり ──► VACANCIES ──┐
                                   │   (募集中)                  │
                                   │                             ▼
                                   │                        新規 LEASE 締結
                                   │                             │
                                   ├───────► 契約中 ◄────────────┘
                                   │           │
                                   │           ├──► 月次 REVENUE 計上
                                   │           │      (rent / fee → income)
                                   │           │
                                   │           ├──► REPAIRS 発生
                                   │           │      (expense, depreciation)
                                   │           │
                                   │           └──► DOCUMENTS 保管
                                   │                (契約書・領収書・点検)
                                   │
                                   └─► 改修中 ──► 保有中に戻る ──► 売却済
```

---

## 3. Money flow — where the numbers come from

```
   INCOME side                                   EXPENSE side
   ───────────────                               ─────────────────
   LEASES                                        REPAIRS
   ├ monthlyRent                                 ├ costActual
   ├ commonAreaFee                               managementFee
   ├ keyMoney / 礼金            ┐         ┌──   propertyTax / 都市計画税
   └ renewalFee / 更新料        │         │     insuranceFee
   VACANCIES → offeringRent     │         │     hoaFee, waterUtility, cleaning
   parkingIncome                ▼         ▼     loanRepayment + loanInterest
   otherIncome              ┌─────────────────┐  depreciationMonthly
                            │ MonthlyFinancial │
                            │   (per 物件 ×    │
                            │    year×month)   │
                            └────────┬─────────┘
                                     ▼
                            ┌─────────────────┐
                            │  CALCULATORS    │
                            │  NOI = 収入−経費 │
                            │  CF  = NOI−返済−利息
                            │  PL  = NOI−減価償却
                            │  Net Yield      │
                            └────────┬─────────┘
                                     ▼
                            ANALYTICS / DASHBOARD / REPORTS
```

Key formulas:

- `NOI = totalIncome − operatingExpenses`
- `CF  = NOI − loanRepayment − loanInterest`
- `PL  = NOI − depreciationMonthly`
- `Net Yield = annual NOI / acquisitionCostJPY × 100`

---

## 4. Alert flow — what triggers a notification

```
   LEASES.endDate    近づく ─────────────►  lease_expiry
   REVENUE 未入金    検知   ─────────────►  rent_arrears
   REPAIRS 期日      到来   ─────────────►  repair_due
   定期点検 期日     到来   ─────────────►  inspection_due
   ローン支払日      到来   ─────────────►  loan_payment
   保険更新日        到来   ─────────────►  insurance_renewal
                                            │
                                            ▼
                                   NOTIFICATIONS センター
                                   (priority: high / medium / low)
                                            │
                                            ▼
                                   DASHBOARD に集約表示
```

---

## 5. Module summary

| Module | Role | Feeds into |
|---|---|---|
| Dashboard | Portfolio snapshot, alerts, entry screen | — |
| Properties | Core entity; every record links to a property | All other modules |
| Leases | Tenants, contract terms, rent schedule | Revenue, Notifications |
| Vacancies | Unit listing & recruiting (SUUMO / HOMES / etc.) | Leases |
| Repairs | Maintenance records & contractors | Revenue (expense), Notifications |
| Revenue | Monthly income / expense per property | Analytics, Reports |
| Documents | Contracts, certificates, inspection reports | Properties, Leases, Repairs |
| Tasks | Per-property to-dos | Notifications |
| Analytics | Cross-property KPIs, trends, yield | Reports, Dashboard |
| Reports | PDF / CSV export, monthly close, owner reports | — |
| Notifications | Auto-derived alerts from the modules above | Dashboard |
| Import | Bulk CSV / Excel ingestion | Properties, Leases, Revenue |
| Settings | Currency display (円 / ドル / 両方), user prefs | All modules |
