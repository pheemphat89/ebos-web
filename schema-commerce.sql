-- EBOS — Commerce migration: Sales, Purchasing, Inventory, Marketing.
-- Run after schema-catalog-v2.sql in the Supabase SQL Editor.
-- Mirrors src/lib/supabase/database.types.ts — keep both in sync.

-- ---------------------------------------------------------------------
-- Sales
-- ---------------------------------------------------------------------

create table public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  order_no text not null,
  customer_name text not null,
  status text not null default 'draft' check (status in ('draft', 'confirmed', 'fulfilled', 'cancelled')),
  order_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (company_id, order_no)
);

-- unit_price_exvat is the price EXCLUDING VAT — the entry basis, because
-- product cost (product_costs) is also ex-VAT, so revenue and cost are
-- comparable without adjustment. VAT and inc-VAT totals are derived at
-- read time (src/domain/sales/vat.calc.ts), never stored redundantly.
create table public.sales_order_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  sales_order_id uuid not null references public.sales_orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric(14,2) not null check (quantity > 0),
  unit_price_exvat numeric(14,2) not null check (unit_price_exvat >= 0)
);

-- ---------------------------------------------------------------------
-- Purchasing
-- ---------------------------------------------------------------------

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  po_no text not null,
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'ordered', 'received', 'cancelled')),
  order_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (company_id, po_no)
);

create table public.purchase_order_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric(14,2) not null check (quantity > 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0)
);

-- ---------------------------------------------------------------------
-- Inventory — append-only ledger. Stock on hand for a product is
-- sum(quantity_delta); nothing is ever updated or deleted, matching
-- schema.md's original "Stock Movements" deferred entity, now built.
-- ---------------------------------------------------------------------

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  movement_type text not null check (movement_type in ('purchase', 'sale', 'adjustment')),
  quantity_delta numeric(14,2) not null,
  reference text,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Marketing
-- ---------------------------------------------------------------------

create table public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  channel text not null,
  start_date date not null,
  end_date date,
  budget numeric(14,2) not null default 0,
  spend numeric(14,2) not null default 0,
  attributed_revenue numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------

create index idx_sales_orders_company on public.sales_orders (company_id, order_date desc);
create index idx_sales_order_lines_order on public.sales_order_lines (sales_order_id);
create index idx_purchase_orders_company on public.purchase_orders (company_id, order_date desc);
create index idx_purchase_order_lines_order on public.purchase_order_lines (purchase_order_id);
create index idx_inventory_movements_product on public.inventory_movements (company_id, product_id, created_at desc);
create index idx_marketing_campaigns_company on public.marketing_campaigns (company_id, start_date desc);

-- ---------------------------------------------------------------------
-- RLS — same company-scoped full-CRUD pattern as schema-modules.sql.
-- ---------------------------------------------------------------------

alter table public.sales_orders enable row level security;
alter table public.sales_order_lines enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_lines enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.marketing_campaigns enable row level security;

create policy "member full access to own sales_orders" on public.sales_orders
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own sales_order_lines" on public.sales_order_lines
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own purchase_orders" on public.purchase_orders
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own purchase_order_lines" on public.purchase_order_lines
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own inventory_movements" on public.inventory_movements
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own marketing_campaigns" on public.marketing_campaigns
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));
