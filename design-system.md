# EBOS — Design System

Source spec: `05_UI_GUIDELINE.md`. This doc turns that spec into concrete, implementable
tokens and component rules. Tailwind v4 is CSS-first — these values belong in
`src/app/globals.css` under `@theme`, not in a `tailwind.config.ts`.

## Theme

Modern Enterprise SaaS. Minimal, professional. Reference points: Apple, Stripe, Linear
— light, low-chroma canvas; color used sparingly and functionally (primary actions,
status), never decoratively.

## Color Palette

| Token | Hex | Use |
|---|---|---|
| `--color-primary` | `#0F172A` | Dark ink — headings, sidebar background, primary text |
| `--color-blue` | `#2563EB` | Primary interactive accent — buttons, links, active states |
| `--color-green` | `#10B981` | Success / positive delta |
| `--color-orange` | `#F59E0B` | Warning / attention |
| `--color-red` | `#EF4444` | Error / negative delta |
| `--color-gray-*` | Tailwind's `slate` scale | Text hierarchy, borders, surfaces |

Usage rule: `--color-blue` is the only brand accent that appears on interactive
elements. Green/orange/red are status-only — never used for a button or nav item just
to "look nice." This is what keeps the palette reading as enterprise-grade rather than
decorative.

## Typography

- **Headings:** Geist
- **Body:** Inter
- Weight pairing: headings 600–700, body 400–500 — avoid anything below 400 for body
  text at small sizes, it reads as low-contrast on light backgrounds.

## Grid & Spacing

- **8px spacing system** — every margin/padding value is a multiple of 8px (Tailwind's
  default scale already aligns to this: `2` = 8px, `4` = 16px, etc. Stick to standard
  Tailwind spacing utilities, don't hand-roll arbitrary values like `p-[13px]`).
- **Rounded: `xl`** — Tailwind's `rounded-xl` (12px) is the default corner radius for
  cards, buttons, and inputs. Nothing sharper than `rounded-md` (6px), nothing rounder
  than `rounded-2xl` for large surfaces like modals.

## Components in use

Card, Table, Sidebar, Top Navbar, Search, Breadcrumb, Tabs, Modal, Drawer, Chart,
Badge, Command Palette, Toast — all sourced from shadcn/ui where a primitive exists,
extended (not forked) when EBOS needs something shadcn doesn't ship.

| Component | Notes |
|---|---|
| Sidebar | Dark (`--color-primary` background), collapses to bottom nav/drawer on mobile |
| Top Navbar | Light, houses breadcrumb + search + company/user context |
| Table | Dense mode for data-heavy views (Products, Orders); must support pagination + filter per `features.md` requirements |
| Command Palette | ⌘K-style quick nav/search — not MVP-blocking, but reserve the shortcut now so it isn't claimed by something else |
| Chart | Use a consistent chart library across Analytics/Forecast/Dashboard — pick one in `architecture.md`, don't mix libraries per module |
| Toast | Non-blocking confirmation for CRUD actions (save, delete) — never block on a modal for a successful save |

## Responsive Rules

- Mobile-first Tailwind classes throughout (base styles = mobile, `md:`/`lg:` overrides
  for wider viewports) — matches `06_DEVELOPMENT_RULE.md`'s "Always responsive" rule.
- Sidebar: hidden below `md`, replaced by a bottom tab bar (primary routes only) or a
  slide-out drawer (full nav) — decide per-screen based on how many primary actions a
  screen needs at once.
- Tables: below `md`, either horizontal scroll with sticky first column, or convert to
  a stacked card layout — decide per-table based on column count; >5 columns favors
  horizontal scroll, ≤5 favors card stacking.
