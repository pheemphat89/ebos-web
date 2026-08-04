-- EBOS — module tables migration: Product Master, Suppliers, Costing.
-- Run after schema.sql + schema-signup-policies.sql in the Supabase SQL
-- Editor. Mirrors src/lib/supabase/database.types.ts — keep both in sync.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  sku text not null,
  name text not null,
  category text,
  unit text not null default 'pcs',
  selling_price numeric(14,2),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, sku)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);

-- One row per costing snapshot for a product. "Latest" cost for display =
-- highest created_at per product (see costing repository).
create table public.product_costs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  supplier_id uuid references public.suppliers (id) on delete set null,
  purchase_cost numeric(14,2) not null default 0,
  freight_cost numeric(14,2) not null default 0,
  duty_cost numeric(14,2) not null default 0,
  handling_cost numeric(14,2) not null default 0,
  overhead_cost numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create index idx_products_company on public.products (company_id);
create index idx_suppliers_company on public.suppliers (company_id);
create index idx_product_costs_product on public.product_costs (product_id, created_at desc);

alter table public.products enable row level security;
alter table public.suppliers enable row level security;
alter table public.product_costs enable row level security;

-- Members get full CRUD on their own company's rows. Finer-grained role
-- permissions (viewer vs editor) are a future phase — MVP has one Owner
-- role per the PRD.
create policy "member full access to own products" on public.products
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own suppliers" on public.suppliers
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own product_costs" on public.product_costs
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));
