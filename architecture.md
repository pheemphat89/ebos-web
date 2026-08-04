# EBOS — Architecture

Source specs: `02_TECH_STACK.md`, `03_PROJECT_STRUCTURE.md`, `06_DEVELOPMENT_RULE.md`.

## Note on a prior scaffold

An earlier working session produced a scaffold with business logic centralized in a
top-level `src/domain/` folder shared across features. `03_PROJECT_STRUCTURE.md`
instead wants each feature to own its own `calculations/`, `types/`, and `data/`
folders. **This doc follows `03_PROJECT_STRUCTURE.md`** — the folder structure below
supersedes the earlier scaffold's layout. Same DDD principle (business logic isolated
from UI, testable without a framework), different shape: per-feature instead of
centralized. The earlier scaffold's actual logic (plan catalog, access-control rules)
gets ported into this shape when the Subscription phase is built, not now.

## Folder Structure

```
src/
  app/                      ← routes only, no business logic
    (auth)/
      login/
      register/
    (app)/
      dashboard/
      products/
      suppliers/
      costing/
      ...
  components/
    shared/                 ← generic components used across 3+ features
    layouts/                ← Sidebar, Header, AppShell
  hooks/                    ← shared React hooks (client-side only)
  lib/                      ← framework glue: Supabase clients, utils, config
  config/                   ← app-level constants (nav structure, feature flags)
  features/
    product/
      components/
      services/             ← orchestrates repository + calculations for this feature
      calculations/         ← pure functions, zero I/O (e.g. margin.ts, cost-engine.ts)
      types/
      data/                 ← sample/seed data for local dev and tests
    supplier/
      (same shape)
    costing/
      (same shape)
    ... one folder per feature in features.md
  database/                 ← Supabase repository layer (query functions only)
  services/                 ← cross-feature services (e.g. auth, notifications)
  types/                    ← shared types used by 2+ features
docs/
tests/
```

## App Router

- Route groups `(auth)` and `(app)` separate unauthenticated and protected routes —
  `(app)` routes check session in a shared layout, not per-page.
- Dynamic routes (`products/[id]`) follow REST-like conventions: list at the parent
  route, detail/edit at `[id]`.

## Feature-first

Every feature under `src/features/` is self-contained: its components, its service, its
pure calculation functions, its types, its sample data. A developer working on Costing
should not need to open `src/features/product/` to understand or modify anything —
Costing imports the *types* it needs from Product's `types/` folder, never Product's
internal components or services.

## Domain-Driven Design

- **`calculations/`** is the closest thing to a "domain layer" per feature — pure
  functions only (e.g. `margin.ts`, `cost-engine.ts`, `selling-cost.ts`), no Supabase
  import, no React import. These are unit-testable with plain function calls.
- **`services/`** orchestrates: calls the repository (`database/`) for raw data, runs
  it through `calculations/`, returns a view model ready for a component to render. This
  is the layer that "knows" both the data shape and the business rule, and it's also
  the only layer that should ever be async.

## Service Layer

Every feature has exactly one entry point for a page to call — its `service.ts`
(e.g. `cost.service.ts`). A page component (`app/(app)/costing/page.tsx`) calls
`getCostingViewModel()`, nothing else. It never imports the repository or a calculation
function directly — that's what makes the service layer a real boundary instead of a
naming convention.

## Repository Pattern

`src/database/` holds one file per major entity (e.g. `product.repository.ts`,
`cost.repository.ts`) — each is the *only* place in the codebase that writes a Supabase
query for that entity. Services call repositories; repositories never call services
(no upward dependency). Swapping a data source later, or adding a caching layer, means
touching one repository file, not every feature that happens to read Product data.

## Server Components vs. Client Components

- **Default: Server Component.** Every `page.tsx` and most of `features/*/components`
  render on the server.
- **`"use client"` only where interactivity is unavoidable**: form state (login,
  create/edit forms), client-side filters/search-as-you-type, modals/drawers with
  local open/close state, command palette.
- Rule of thumb consistent with `06_DEVELOPMENT_RULE.md`: if a component doesn't use
  `useState`, `useEffect`, or a browser-only API, it has no reason to be a Client
  Component.

## What's deferred

- Actual Supabase schema/migrations — Sprint 3, requires a live project.
- Auth implementation — Sprint 4 / Phase B.
- The Subscription-tier + multi-agent AI Copilot expansion from the earlier design
  exploration — revisited once core modules (Phases C–E) are built and validated,
  per `PRD.md`'s Roadmap.
