# SmartBiz — Next Steps Handoff

## Current State (v0.2 — Frontend Prototype)

All UI is built with local React state (no persistence). The app is a fully functional interactive prototype
ready to be connected to a real backend.

---

## Priority 1 — Backend & Data Persistence

### Option A: Supabase (Recommended for SME speed)
- Run: `figma make supabase` skill to scaffold the connection
- Tables to create:
  - `sales_records` — mirrors `SaleRecord` interface in `src/components/execution/SalesEntry.tsx`
  - `purchase_orders` + `po_items`
  - `ar_ap_entries`
  - `budget_lines` (line_id, month_index, budget, forecast, actual, locked)
  - `products` (sku, name_th, name_en, unit, reorder_point, lead_time_days)
  - `inventory_movements` (product_sku, week, sales_qty, purchase_qty)
  - `custom_fields` (entity_type, entity_id, key, value)
- Replace `useState(seed[])` in each execution component with `useQuery` / `useMutation`

### Option B: Firebase / PocketBase / Node+Postgres
- Same schema, swap fetch calls

---

## Priority 2 — Authentication & Multi-User

- Add Supabase Auth (email/password or LINE Login for Thai SME)
- Role-based access:
  - `owner` — full access including lock/approve budget
  - `staff` — execution section only (SalesEntry, POEntry, ARAPEntry)
  - `accountant` — finance + AR/AP + reports read-only
- Row-level security in Supabase: staff can only see their own records

---

## Priority 3 — Real Data Integration

### Sales Entry → Real P&L
- When a SaleRecord is saved, auto-post revenue to P&L `actual` for that month
- When AR status changes to "paid", mark as collected

### PO Entry → Inventory / PSI
- When PO status = "complete", add `weeklyPurchase` entry in PSI table
- Deduct from inventory on sale

### AR/AP → Cash Flow
- Auto-populate Finance view cash flow chart from AR/AP actuals

---

## Priority 4 — Mobile PWA

- Add `vite-plugin-pwa` for offline support (staff can enter sales without internet)
- Add to `vite.config.ts`:
  ```ts
  import { VitePWA } from 'vite-plugin-pwa'
  ```
- Key pages to cache offline: SalesEntry, POEntry
- Sync queue: save to IndexedDB when offline, push to Supabase on reconnect

---

## Priority 5 — Reports Enhancement

### P&L Report (`src/components/reports/PnLReport.tsx`)
- Connect to live `budget_lines` table
- Add PDF export (use `@react-pdf/renderer` or `jsPDF`)
- Add Excel export (`xlsx` library)
- Add period comparison (this year vs last year)

### PSI Report (`src/components/reports/PSIReport.tsx`)
- Pull real inventory movements from `inventory_movements` table
- Auto-generate PO draft when urgency = "critical" (one-click → POEntry prefilled)

### Budget/Forecast (`src/components/planning/BudgetForecast.tsx`)
- Lock month sends approval notification (email / LINE Notify)
- Version history: save snapshots of forecast revisions

---

## Priority 6 — AI Agents (real)

- Connect AI Agents page to Claude API (claude-sonnet-5 recommended)
- System prompt should include: business name, product list, last 3 months P&L actuals
- Suggested actions:
  - Auto-generate PSI recommendation text
  - Anomaly detection on AR/AP (compare month-over-month)
  - Sales forecast via time-series (Claude can do basic extrapolation with structured data)

```ts
// Example prompt construction
const systemPrompt = `
  You are a business analytics assistant for ${businessName}.
  This month revenue: ฿${currentRevenue.toLocaleString()}.
  Top products: ${topProducts.join(', ')}.
  Answer in ${lang === 'th' ? 'Thai' : 'English'}.
`
```

---

## Priority 7 — Marketplace Integrations

| Marketplace | API Available | Notes |
|---|---|---|
| Shopee | ✅ Shopee Open Platform | Pull orders automatically |
| Lazada | ✅ Lazada Open Platform | Similar to Shopee |
| Grab Food | ❌ No public API | Manual CSV import |
| LINE OA | ✅ LINE Messaging API | Can auto-create sales records from chat orders |

---

## File Map

```
src/
  App.tsx                         ← Main router + layout
  i18n.ts                         ← All TH/EN strings
  index.css                       ← Design tokens (CSS variables)
  components/
    Sidebar.tsx                   ← Desktop nav (add new pages here)
    BottomNav.tsx                 ← Mobile tab bar
    Dashboard.tsx                 ← KPI cards + charts
    PageViews.tsx                 ← Sales/Finance/Inventory/AI views
    execution/
      SalesEntry.tsx              ← Sales record form + list
      POEntry.tsx                 ← Purchase order form + list
      ARAPEntry.tsx               ← AR/AP entry form + list
    reports/
      PnLReport.tsx               ← 12-month P&L with budget/forecast/actual
      PSIReport.tsx               ← Weekly PSI + purchase recommendations
    planning/
      BudgetForecast.tsx          ← Budget/forecast/actual planning table
```

---

## Key Interfaces (TypeScript)

Copy these as your database schema reference:

```ts
// SalesEntry.tsx
interface SaleRecord {
  id: string; date: string; customer: string; phone: string; email: string
  marketplace: string; orderId: string
  items: { product: string; qty: number; price: number }[]
  address: string; province: string; zip: string; tracking: string
  status: 'pending'|'processing'|'shipped'|'delivered'|'cancelled'
  total: number
  customFields: { key: string; value: string }[]
}

// POEntry.tsx
interface PO {
  id: string; date: string; supplier: string; deliveryDate: string
  paymentTerms: string; items: POItem[]; status: POStatus
  total: number; note: string
  customFields: { key: string; value: string }[]
}

// ARAPEntry.tsx
interface ARAPRecord {
  id: string; date: string; dueDate: string
  type: 'ar'|'ap'; category: string; counterparty: string
  description: string; amount: number
  status: 'pending'|'approved'|'paid'|'overdue'
  customFields: { key: string; value: string }[]
}
```

---

## Design Tokens (CSS Variables in `src/index.css`)

All colors are CSS variables — swap them for your brand palette in one place:
- `--primary`: Sky blue `#0284c7` → change to brand color
- `--accent`: Emerald `#059669`
- `--sidebar-bg`: Navy `#0f172a`
- `--background`: Light slate `#f0f4f8`
- `--card`: White `#ffffff`

---

*Generated: July 2025 · SmartBiz v0.2*
