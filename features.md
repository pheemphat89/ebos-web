# EBOS — Feature List

Status legend: **MVP** (Phases A–E and immediate next), **Next** (post-MVP, near-term), **Future** (later phase, per PRD "Out of Scope").

| Feature | Status | Description |
|---|---|---|
| Authentication | MVP | Login, logout, register, session handling, protected routes |
| Dashboard | MVP | Post-login home — KPI overview, module shortcuts, AI Copilot summary |
| Product | MVP | Product Master — SKU, category, brand, unit of measure, hierarchy |
| Supplier | MVP | Supplier records, lead time, payment terms, linked purchase history |
| Customer | Next | Customer records, segments, linked sales history |
| Warehouse | Next | Physical/virtual warehouse locations, per-location stock |
| Inventory | Next | Stock on hand, reserved, reorder point, stock movements |
| Costing | MVP | Cost Engine — purchase cost, landed cost, overhead allocation, margin calculation |
| Pricing | Next | Pricing Engine — price lists, channel pricing, promotion rules |
| Sales | Next | Sales orders, order lines, sales intelligence views |
| Purchasing | Next | Purchase orders, order lines, supplier performance |
| Analytics | Next | Cross-module reporting — GP, ROI, trend views |
| Forecast | Next | Demand/sales forecasting per product |
| AI Copilot | Next | Single AI assistant reading unified data, giving recommendations |
| Settings | MVP | Company profile, user profile, preferences |
| Billing | Future | Subscription management, invoices, payment method |
| Notifications | Future | In-app and email alerts (low stock, cost variance, etc.) |

## Notes

- **Costing is MVP**, ahead of Pricing/Sales, because margin accuracy is the PRD's core
  problem statement — it needs to exist before Pricing or Sales Intelligence have
  anything meaningful to build on.
- **Customer, Warehouse, Inventory** are marked Next rather than MVP: Phase E (Cost
  Engine) doesn't strictly require them, though Inventory will be needed soon after for
  Purchasing to make sense. Revisit this ordering once Phase E is underway.
- Table order here matches the module list in `PRD.md`, not build order — see
  `PRD.md`'s Roadmap table for the actual phase sequence.
