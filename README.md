# EBOS — Enterprise Business Operating System

## Architecture at a glance

```
src/
  app/                      ← Next.js App Router: routes only, no business logic
    (auth)/login/
    (app)/dashboard/
    globals.css              ← Tailwind v4 tokens (design system source of truth)
  domain/                    ← Pure business rules, zero framework/DB dependency
    plans/                   ← Plan catalog (Ant/Bee/Bever) + types
    access-control/          ← Gating rules (hasModuleAccess, assertWithinLimit, etc.)
  features/                  ← Feature-first: each feature owns its full stack
    dashboard/
      services/               ← Repository (Supabase queries) + application service
      components/             ← Presentational, composed by dashboard-view.tsx
    auth/
      actions/                ← Server Actions
      components/             ← Client components (only where interactivity is needed)
  components/ui/             ← shadcn/ui primitives, shared across all features
  lib/
    supabase/                ← client.ts (browser) / server.ts (server) / database.types.ts
```

## Why it's organized this way

**Feature-first, not layer-first.** `src/features/dashboard/` contains everything the
dashboard needs — its service, its repository, its components — in one place. Compare
that to a layer-first structure (`src/services/`, `src/components/`, `src/hooks/` all
mixed across every feature) which becomes unnavigable past a handful of features. When
EBOS adds a Sales module, it gets its own `src/features/sales/` directory that mirrors
this same internal shape — predictable, and nothing to untangle from dashboard code.

**Domain layer has zero I/O.** `src/domain/plans` and `src/domain/access-control`
import nothing from Next.js, React, or Supabase. That's deliberate: these are the
business rules (what does Bee include, is a company over its seat limit), and they
should be testable with plain `vitest` calls, no mocking a database or an HTTP request.
The repository (`company-access.repository.ts`) is the only file that knows Supabase
table names — swapping databases later touches one file.

**Server Components by default.** Every file in `app/` and most of `features/*/components`
have no `"use client"` directive, meaning they render on the server and ship zero JS to
the browser for that piece of UI. `"use client"` appears in exactly two places right now:
`login-form.tsx` (needs form state) — that's the whole client bundle for the auth feature.

**Service layer is mandatory, not optional.** `dashboard/page.tsx` calls
`getDashboardViewModel(companyId)` and renders the result — it does not query Supabase,
does not check plan access, does not format numbers. All of that lives in
`dashboard.service.ts`, which composes the repository and the domain layer. This is what
"separate business logic from UI" means concretely: if you can't unit-test a piece of
logic without importing a React component, it's in the wrong file.

## Design system

Tokens live in `src/app/globals.css` under `@theme` — Tailwind v4's CSS-first config,
no `tailwind.config.ts` needed. Two things worth knowing:

1. **The product UI is light and neutral**, with a dark sidebar and a restrained gold
   accent (`--color-brand`) reserved for primary actions and active states — the Stripe/
   Linear/Vercel/Notion pattern. This is a deliberate departure from the darker,
   more theatrical treatment used on the public marketing site; a tool people work in
   all day should not be visually loud.
2. **Dark mode exists** (`.dark` class overrides in globals.css) as a user preference,
   not the default identity.

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project URL + anon key
npm run dev
```

Requires a Supabase project with the schema from the `access-control` package
(`companies`, `brands`, `branches`, `user_company_roles`, `v_company_usage` view)
already applied, and `src/lib/supabase/database.types.ts` regenerated against it:

```bash
npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
```

## shadcn/ui components

`components.json` is configured; primitives currently in `src/components/ui/`
(`button`, `card`, `input`, `badge`) were hand-authored to match our tokens rather than
pulled via the CLI, since the CLI needs a live project to run against. Once the repo
is initialized for real, running `npx shadcn add <component>` for anything new
(dialog, select, dropdown-menu, etc.) will match this same token system automatically
because `components.json` already points at `globals.css`.

## What's intentionally not built yet

- **Module pages** (Sales, Inventory, CRM, etc.) — dashboard links to `/modules/:id`,
  which doesn't exist. Same pattern as dashboard: repository → service → view model →
  presentational components.
- **Signup flow** — login exists; account/company creation does not.
- **Agent orchestrator** — `dashboard.service.ts` currently returns placeholder
  advisor findings (clearly marked). The real version calls an AI service that reads
  from the analytics warehouse (see the original architecture doc) and is scoped to
  only the agents the company's plan unlocks.
- **Billing** — plan changes are assumed to already be correct in the `companies` table;
  no Stripe webhook handler exists yet.
