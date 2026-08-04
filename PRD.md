# EBOS — Product Requirements Document

## Vision

To make entrepreneurial success predictable.

## Mission

Build an AI-powered Business Operating System for SMEs that helps entrepreneurs make
professional business decisions through Costing, Pricing, Sales Intelligence, Analytics,
Forecasting, and an AI Copilot — the kind of decision support a large enterprise gets
from a full finance and operations team, made accessible to a business with neither the
headcount nor the budget for one.

## Target Customer

| Segment | Why EBOS fits |
|---|---|
| SME (general) | Needs enterprise-grade decision tools without enterprise cost or complexity |
| Manufacturer | Costing and cost-engine accuracy directly determines margin survival |
| Distributor | Purchasing, inventory, and multi-warehouse visibility are core to the business |
| Retail | Pricing, promotions, and sales intelligence drive day-to-day decisions |
| E-commerce | Needs the same data model across online channels plus fast-moving SKU economics |
| Service business | Lighter on inventory, heavier on costing (labor/time) and pricing logic |

## Problems

- **Decisions are made on incomplete data.** Sales, cost, and inventory data typically
  live in separate spreadsheets, POS exports, or a bookkeeper's records — never in one
  place at the moment a pricing or purchasing decision needs to be made.
- **Costing is guesswork.** Landed cost, overhead allocation, and true margin per SKU
  are rarely calculated consistently, so "profitable" products are sometimes not.
- **No access to expert judgment.** A large company has a CFO, a pricing analyst, a
  demand planner. An SME owner has themselves, and whatever time is left after running
  the business.
- **Existing software is built for enterprises, not SMEs.** Traditional ERPs are
  expensive, slow to implement, and visually/operationally heavier than an SME team can
  realistically adopt.

## Solution

A single operating system that unifies Product, Supplier, Cost, Pricing, Sales,
Inventory, Purchasing, and Finance data, with an AI Copilot layered on top that reads
that unified data and gives the same caliber of recommendation a specialist would —
without requiring the SME to hire one.

## Modules

**Core (MVP):** Product Master, Supplier, Cost Engine, Pricing Engine, Sales
Intelligence, Analytics, Forecast, Inventory, Purchasing, Finance, AI Copilot.

**Future:** Multi Company, Multi User, Role Permission, Subscription (tiered plans),
Enterprise SaaS features (audit logs, SSO, advanced permissions).

> Note: an earlier design exploration specified three subscription tiers (Basic/
> Advance/Enterprise) and a multi-agent AI advisory board (CFO/CEO/CMO/COO/CDO/CHRO/CTO
> personas). That work is not abandoned — it's the concrete shape the "Subscription"
> and "AI Copilot" future-phase items above will take once the core modules are built
> and validated. MVP scope ships a single AI Copilot, not a multi-agent board.

## Roadmap

Documentation and design foundation first, then build in dependency order — layout and
auth are prerequisites for every module after them; Product Master is a prerequisite
for Supplier, Costing, Pricing, and everything downstream.

| Phase | Scope |
|---|---|
| Docs & Design | PRD, feature list, schema outline, sitemap, design system, architecture doc |
| Phase A | Global layout, sidebar, header, theme, navigation, responsive shell |
| Phase B | Authentication, protected routes, session, company creation |
| Phase C | Product Master (CRUD, search, filter, pagination) |
| Phase D | Supplier (CRUD, search, filter) |
| Phase E | Cost Engine (calculation, cost breakdown, summary, simulation) |
| Later | Pricing, Sales, Inventory, Purchasing, Analytics, Forecast, AI Copilot, Billing |

## Success Metrics

To be finalized with real usage data. Working hypotheses to validate, not committed
targets:
- Time from signup to first meaningful decision made in EBOS (target: same day)
- % of connected SMEs with at least one data source actively syncing after 30 days
- Gross margin accuracy improvement reported by users vs. their prior process
- Retention at 90 days

## Out of Scope (for now)

- Multi-company and multi-user support (future phase)
- Role-based permissions beyond a single owner/admin (future phase)
- Paid subscription tiers and billing (future phase)
- Multi-agent AI advisory board — MVP ships one AI Copilot, not seven personas
- Native mobile apps (web-responsive only for MVP)
- Non-Thai/English localization
