# EBOS — Database Schema (Entities)

Conceptual entity design only — no SQL yet. SQL migrations are Sprint 3, once these
entities are confirmed and a Supabase project exists to apply them to.

## Core entity flow

```
Company
  └─ has many Users (via a role)
  └─ has many Products, Suppliers, Customers

Product
  └─ has Costs (purchase, landed, overhead)
  └─ has Pricing (list price, channel price)
  └─ appears on Sales Order lines and Purchase Order lines

Sales Order ← Customer
Purchase Order ← Supplier

Company → Products → Costs → Pricing → Sales → Analytics
```

Analytics is a read model over everything upstream of it, not a separate data-entry
entity — see `docs/architecture/architecture.md` for how this maps to the
service/repository layers.

## Entities

### Company
The tenant boundary. Every other entity (directly or via Product/Order) belongs to
exactly one Company. All Row-Level Security policies key off this.

### User
A person who can log in. A User can belong to more than one Company in the future
(Multi Company, out of scope for MVP) but MVP assumes one User → one Company.

### Role
Defines what a User can do within a Company (e.g. Owner, Admin). MVP likely needs
only one role (Owner); the entity exists now so Role Permission (future phase) doesn't
require a schema migration later, just new rows and enforcement logic.

### Product
The Product Master. Central entity that Cost, Pricing, Inventory, and Order lines all
reference. Includes category/brand grouping (see `features.md` — Product).

### Supplier
Vendor a Company purchases Products from. Referenced by Purchase Orders.

### Customer
Buyer a Company sells Products to. Referenced by Sales Orders. Marked "Next" in
`features.md`, but the entity is listed here now since Sales Order depends on it.

### Sales Order
A sale transaction, with one or more line items referencing Products. Source for
Sales Intelligence and Analytics.

### Purchase Order
A purchasing transaction, with one or more line items referencing Products and one
Supplier. Source for landed cost calculation and inventory replenishment.

### Inventory
Stock position per Product (and, once Warehouse exists, per location). Updated by
Sales Order fulfillment and Purchase Order receipt.

### Cost
Cost Engine records tied to a Product — purchase cost, landed cost components
(freight, duty, handling), and overhead allocation. This is what Phase E builds against.

### Pricing
Price list entries tied to a Product, potentially varying by channel. Downstream of
Cost — margin depends on both existing together.

## Deferred to later schema passes

- Warehouse (multi-location inventory)
- Promotions, Currencies, Taxes (pricing complexity)
- Stock Movements, Forecast, Budget (operational history/projection)
- Notifications, Audit Logs (system-level, not business-domain)

These aren't dropped — they're the same list from the original database design notes,
just sequenced after the core entities above so Sprint 3 doesn't try to stand up 20+
tables before any of them have a working feature built against them.
