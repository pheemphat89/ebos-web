# SME AI Advisory Platform — System Architecture & Data Model

## 1. What you're actually building

Three systems bolted together, and they should stay conceptually separate even though they share a UI:

1. **Operational data platform** — sales, purchasing, inventory, warehouse, CRM, HR, finance. This is an ERP/BI problem: transactional writes + analytical reads.
2. **Multi-tenant SaaS shell** — company signup, user/role management, billing, permissions.
3. **AI agent advisory layer** — CEO/CFO/CMO/etc. agents that read #1's data and produce recommendations. This is a *consumer* of the data platform, not a replacement for it. Don't let the AI layer touch raw data directly — it should query through the same governed data model everyone else uses.

The biggest risk in a build like this is trying to build all three at once. Sequence matters (see §7).

---



## 2. High-level architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                     │
│  Company workspace switcher → Role-based dashboards         │
└───────────────────────┬─────────────────────────────────────┘
                        │ REST/GraphQL (tenant-scoped JWT)
┌───────────────────────▼───────────────────────────────────────┐
│                    API Gateway / BFF layer                    │
│   - AuthN (Clerk/Auth0/Supabase Auth)                         │
│   - AuthZ (tenant_id + role + module permission check)        │
└──────┬─────────────┬─────────────┬──────────────┬─────────────┘
       │             │             │              │
┌──────▼─────┐ ┌─────▼──────┐ ┌────▼────────┐ ┌───▼─────────────┐
│ Core Domain│ │  Analytics │ │  AI Agent   │ │  Integration    │
│  Services  │ │  Service   │ │ Orchestrator│ │  Service        │
│ (sales,    │ │ (forecast, │ │ (CFO/CMO/   │ │ (Shopify, Meta  │
│  purchase, │ │  GP, ROI,  │ │  COO etc.   │ │  Ads, POS,      │
│  inventory,│ │  ROAS calc)│ │  agents +   │ │  accounting     │
│  CRM, HR,  │ │            │ │  memory)    │ │  software APIs) │
│  finance)  │ │            │ │             │ │                 │
└──────┬─────┘ └─────┬──────┘ └────┬────────┘ └───┬─────────────┘
       │             │             │              │
       └─────────────┴───────┬─────┴──────────────┘
                             │
                  ┌──────────▼────────────┐
                  │   Postgres (OLTP)     │
                  │   + row-level tenant  │
                  │   isolation           │
                  └──────────┬────────────┘
                             │ CDC / nightly ETL
                  ┌──────────▼────────────┐
                  │  Analytics warehouse  │
                  │  (star schema, for    │
                  │   BI + agent context) │
                  └───────────────────────┘
```

**Why split OLTP from analytics early:** the moment you compute GP, ROI, ROAS, and forecasts on live transactional tables, your dashboards get slow and your writes get risky. Even at small scale, stand up a simple star schema (dbt or plain SQL views) that the analytics service and AI agents read from. This also gives the AI agents a stable, well-labeled schema to reason over instead of raw OLTP tables.

---



## 3. Multi-tenancy model

For an SME-facing product, **shared database, row-level isolation** is the right call (not separate DB per tenant — too expensive to operate at your stage).

- Every table carries `company_id` (tenant key).
- Enforce isolation with Postgres **Row-Level Security (RLS)**, not just application-layer filtering. App-layer-only isolation is the #1 way multi-tenant SaaS apps leak data across customers.
- JWT carries `company_id` + `user_id` + `role`; every DB session sets `SET app.current_company_id` before querying, and RLS policies key off that.
- One user can belong to multiple companies (many-to-many `user_company_roles`), matching your "login with different company then role" requirement.

```sql
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,
  created_at timestamptz default now()
);

create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  created_at timestamptz default now()
);

create table roles (
  id uuid primary key default gen_random_uuid(),
  name text not null,        -- 'owner','cfo_view','sales_manager','warehouse_staff', etc.
  permissions jsonb not null -- module-level CRUD grants
);

create table user_company_roles (
  user_id uuid references users(id),
  company_id uuid references companies(id),
  role_id uuid references roles(id),
  primary key (user_id, company_id, role_id)
);
```

Role/permission model should be **module + action** based (`sales.read`, `finance.write`, `hr.read_sensitive`), not hardcoded per persona — you'll want custom roles per SME eventually.

---



## 4. Core data model by module

Group tables into bounded contexts (each can become its own service later, but start as schemas in one Postgres instance — don't over-engineer microservices on day one).

### 4.1 Product & Pricing

```
products (id, company_id, sku, name, category_id, uom, status)
product_hierarchy (id, company_id, parent_id, name, level)  -- category > subcategory > brand
product_costs (id, product_id, cost_type['purchase','landed','setup'], amount, currency, effective_date)
price_lists (id, product_id, channel, price, margin_pct, effective_date)
```

`landed_cost` = purchase_cost + freight + duties + handling, allocated per unit — model as a separate `cost_type` row rather than a single column, since SMEs constantly re-allocate these.

### 4.2 Sales & Forecasting

```
sales_orders (id, company_id, channel, customer_id, order_date, status, total_amount)
sales_order_lines (id, order_id, product_id, qty, unit_price, discount, cogs_snapshot)
sales_forecasts (id, company_id, product_id, period, forecast_qty, method['moving_avg','ml_model'], confidence)
```

GP, margin, ROI are **computed, not stored** — build them as SQL views or dbt models over these base tables so the definition lives in one place:

```sql
create view v_gross_profit as
select sol.order_id, sol.product_id,
       (sol.unit_price - sol.cogs_snapshot) * sol.qty as gross_profit,
       (sol.unit_price - sol.cogs_snapshot) / nullif(sol.unit_price,0) as gp_margin_pct
from sales_order_lines sol;
```



### 4.3 Purchasing & Supply Chain

```
suppliers (id, company_id, name, lead_time_days, payment_terms)
purchase_orders (id, company_id, supplier_id, order_date, expected_date, status)
purchase_order_lines (id, po_id, product_id, qty, unit_cost)
inventory_levels (id, company_id, warehouse_id, product_id, qty_on_hand, qty_reserved, reorder_point)
warehouses (id, company_id, name, location)
inventory_movements (id, warehouse_id, product_id, movement_type, qty, ref_type, ref_id, moved_at)
```



### 4.4 CRM & Customer Service

```
customers (id, company_id, name, segment, lifetime_value, acquisition_channel)
leads (id, company_id, status, source, owner_user_id)
support_tickets (id, company_id, customer_id, status, priority, sla_due_at, resolved_at)
```



### 4.5 Marketing & Ads

```
campaigns (id, company_id, channel['meta','google','tiktok'], budget, start_date, end_date)
ad_performance (id, campaign_id, date, spend, impressions, clicks, conversions, revenue_attributed)
```

`ROAS = revenue_attributed / spend`, computed as a view. Pull raw data via each channel's API into `ad_performance` through the Integration Service (§6).

### 4.6 HR

```
employees (id, company_id, department, role_title, hire_date, status)
payroll_runs (id, company_id, period, total_cost)
performance_reviews (id, employee_id, period, rating)
```



### 4.7 Finance

```
chart_of_accounts (id, company_id, account_code, account_name, account_type)
journal_entries (id, company_id, entry_date, reference, description)
journal_lines (id, entry_id, account_id, debit, credit)
```

Balance Sheet and P&L are **derived views** over `journal_lines` grouped by `account_type` — don't hand-maintain separate BS/PnL tables, or they'll drift from the ledger. This is standard double-entry accounting; if you don't want to build a ledger engine yourself, integrate with Xero/QuickBooks API instead and treat Finance as a read-through integration rather than a native module (see §6 — this is the highest-risk module to build in-house).

### 4.8 Operations & Security

```
operational_metrics (id, company_id, metric_type, value, period)  -- generic KPI store
audit_logs (id, company_id, user_id, action, entity, entity_id, occurred_at)
security_events (id, company_id, event_type, severity, detected_at)
```

---



## 5. The AI Agent Layer

This is the differentiated part, so design it deliberately rather than as "GPT wrapper per persona."

**Pattern: one orchestrator, many specialist agents, shared context.**

```
User asks (or scheduled trigger fires)
        │
        ▼
Orchestrator Agent (routes the question)
        │
   ┌────┴────┬────────┬─────────┬─────────┐
   ▼         ▼        ▼         ▼         ▼
 CFO Agent CMO Agent COO Agent CHRO Agent CDO Agent
   │         │        │         │         │
   └────┬────┴────────┴─────────┴─────────┘
        ▼
  Each agent queries the ANALYTICS WAREHOUSE
  (not raw OLTP) via a constrained tool:
  - get_financial_summary(company_id, period)
  - get_sales_trend(company_id, product_id, period)
  - get_inventory_health(company_id)
  - get_ad_performance(company_id, channel, period)
        │
        ▼
  Agent produces: finding + recommendation + confidence + data cited
        │
        ▼
  Orchestrator synthesizes cross-functional answer
  (e.g. CFO flags margin drop → CMO checks if ad spend
  is the cause → COO checks if it's a landed cost issue)
        │
        ▼
  Response shown to user with drill-down links back to
  the actual dashboard/report the recommendation came from
```

Key design decisions:

- **Agents are prompt + tool-scoped roles, not separate models.** Each "CFO agent" = a system prompt defining its lens (liquidity, margin, cost control) + a fixed set of read-only SQL/API tools scoped to finance tables. Same underlying LLM (e.g. Claude) for all agents initially — differentiate by prompt/tools/data scope, not by model.
- **Ground every recommendation in a citation to real data.** Never let an agent state a number it didn't pull from a tool call — this is where trust is won or lost with SME owners who are betting their business on the recommendation.
- **Memory/context per company:** store a rolling summary of past agent conversations and decisions per company (`agent_memory` table) so recommendations build on prior context instead of resetting every session.
- **Human-in-the-loop by default.** These agents should recommend, and a person clicks "apply" (e.g. adjust reorder point, pause a campaign) — don't wire agents to auto-execute financial or inventory actions until you have a long track record of trust and audit logging.
- **Cost control:** cache agent outputs per period (e.g. daily CFO summary) rather than recomputing on every page load; only re-run on-demand queries live.

```sql
create table agent_memory (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id),
  agent_type text, -- 'cfo','cmo','coo', etc.
  period text,
  summary text,
  key_findings jsonb,
  created_at timestamptz default now()
);
```

---



## 6. Integrations (build vs. don't-rebuild)

Don't rebuild what already exists well — integrate:


| Domain                     | Recommendation                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Accounting / GL / BS / PnL | Integrate Xero or QuickBooks API rather than building a ledger from scratch — huge scope and compliance risk to own natively early on |
| Ad performance             | Meta Marketing API, Google Ads API, TikTok Ads API — pull daily into `ad_performance`                                                 |
| E-commerce sales           | Shopify/WooCommerce/Lazada/Shopee APIs depending on your target SME market                                                            |
| Payroll                    | Local payroll provider API per market (payroll rules are country-specific and easy to get wrong)                                      |


Native-build priority should be: Sales, Inventory/Warehouse, CRM, Product/Pricing — these are your core differentiators and where the AI agents add the most unique value. Finance and HR are better as integrations first, native later if you must.

---



## 7. Suggested build sequence

1. **Foundation:** multi-tenant auth, company/role model, Postgres + RLS, empty dashboard shell.
2. **One vertical slice end-to-end:** Product → Sales → Inventory, with real GP/margin views. Prove the data model and the analytics-warehouse sync before adding more modules.
3. **First AI agent (CFO or COO)** reading from that one vertical slice. Prove the agent pattern (tool calls, grounding, memory) before multiplying personas — 7 half-working agents are worse than 1 solid one.
4. **Expand modules** (Marketing/Ads, CRM, Warehouse) feeding the same warehouse.
5. **Add remaining agents** once the orchestration pattern is proven.
6. **Finance/HR as integrations**, then Ops/Security dashboards last (lowest differentiation, highest "nice to have").

---



## 8. Suggested stack (pragmatic, not exotic)

- **Frontend:** Next.js + Tailwind + shadcn/ui, role-aware layouts per persona dashboard
- **Backend:** Node/TypeScript (NestJS) or Python (FastAPI) — pick whichever your team knows; both integrate fine with Postgres RLS and LLM SDKs
- **DB:** Postgres (Supabase is a fast way to get RLS + auth + Postgres together for an MVP)
- **Analytics warehouse:** start as Postgres views/materialized views; graduate to dbt + a warehouse (BigQuery/Snowflake/ClickHouse) only once data volume or query complexity demands it
- **AI orchestration:** Claude API with tool use for each agent; an orchestrator layer (LangGraph or a hand-rolled router) to manage multi-agent routing and shared memory
- **Job scheduling:** for nightly ETL, ad-data pulls, forecast recompute — a queue (BullMQ/Temporal) rather than cron scripts once you have real customers

---



## 9. Immediate next step

Given you already have a spec, the highest-leverage next action is: build the vertical slice in §7 step 2 (Product → Sales → Inventory + GP views) end-to-end for one fake company, including RLS, before writing any agent code. That validates your hardest architectural bet (tenant isolation + analytics views) cheaply. Happy to scaffold that slice's schema and API next if useful.