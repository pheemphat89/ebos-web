# EBOS — UI Sitemap

Routes grouped by App Router route group, matching `docs/architecture/architecture.md`.

## `(auth)` — unauthenticated

| Route | Purpose |
|---|---|
| `/login` | Sign in |
| `/register` | Create account + company (Phase B) |

## `(app)` — authenticated, protected

| Route | Purpose | Phase |
|---|---|---|
| `/dashboard` | Post-login home — KPIs, module shortcuts, AI Copilot summary | A/B |
| `/products` | Product Master — list, search, filter, pagination | C |
| `/products/[id]` | Product detail / edit | C |
| `/suppliers` | Supplier list | D |
| `/suppliers/[id]` | Supplier detail / edit | D |
| `/costing` | Cost Engine — calculation, breakdown, summary, simulation | E |
| `/pricing` | Pricing Engine | Next |
| `/sales` | Sales orders + Sales Intelligence | Next |
| `/analytics` | Cross-module reporting | Next |
| `/inventory` | Stock positions | Next |
| `/purchasing` | Purchase orders | Next |
| `/settings` | Company profile, user profile, preferences | B/MVP |

## Notes for Phase A (Global Layout)

- Sidebar groups routes the same way `features.md` groups them functionally, not
  alphabetically: Product/Supplier/Costing/Pricing sit together as "Commerce
  fundamentals," Sales/Purchasing/Inventory as "Operations," Analytics/Forecast as
  "Intelligence."
- Locked/future routes (Billing, Notifications, anything gated by a future
  subscription tier) should render in the sidebar in a visibly disabled state rather
  than being hidden — consistent with the locked-module pattern already validated in
  the earlier dashboard mockups, even though tiering itself is post-MVP.
- Every route above needs a mobile-responsive treatment per `05_UI_GUIDELINE.md` /
  `docs/ui/design-system.md` — sidebar collapses to a bottom tab bar or drawer below
  the `md` breakpoint.
