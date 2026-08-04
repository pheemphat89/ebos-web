-- EBOS — Sales Record v2: the full POS/marketplace record shape.
-- Run after schema-ingestion.sql in the Supabase SQL Editor.
-- Mirrors src/lib/supabase/database.types.ts — keep both in sync.
--
-- Three changes, in order of consequence:
--
-- 1. VAT BASIS FLIPS to inc-VAT. Sales records arrive from POS and
--    marketplaces at the price the customer actually paid, VAT included.
--    An inc-VAT amount at 2dp has no exact ex-VAT representation at 2dp
--    (100.00 inc -> 93.4579... ex), so storing the derived ex-VAT figure
--    would mean the stored number never multiplies back to the customer's
--    real Grand Total. We therefore store what was entered and derive
--    ex-VAT at read time in src/domain/sales/vat.calc.ts — the same
--    "never store what you can derive" rule as before, just the other way
--    round. Dashboards still LEAD with ex-VAT, because cost is ex-VAT.
--
-- 2. Customers become a real entity. Member ID is the natural key; this
--    is what unblocks the CRM, RFM, Segmentation, LTV and Geographic
--    reports that had no data model to stand on.
--
-- 3. Orders gain the channel / branch / promotion / discount-breakdown
--    fields that Channel Performance and Promotion Performance need.

-- ---------------------------------------------------------------------
-- Customers
--
-- Holds personal data (phone, addresses, tax ID). RLS gives the usual
-- tenant isolation, but note that PDPA obligations — retention limits,
-- access requests, deletion — are operational and not solved by RLS
-- alone. member_id is nullable because walk-in customers have none.
-- ---------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  member_id text,
  name text not null,
  phone text,
  shipping_address text,
  zip_code text,
  billing_address text,
  tax_id text,
  customer_branch_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per member per company. Partial index so the many walk-in
-- rows with a null member_id don't collide with each other.
create unique index uq_customers_member on public.customers (company_id, member_id)
  where member_id is not null;
create index idx_customers_company on public.customers (company_id, name);
create index idx_customers_zip on public.customers (company_id, zip_code);

-- ---------------------------------------------------------------------
-- Sales orders — header-level additions.
--
-- Shipping and the coupon/platform/member/point discounts are ORDER
-- level: they arrive once, on the first row of an order, and are blank
-- on that order's remaining rows.
--
-- grand_total_incvat is the total the SOURCE stated. It is deliberately
-- kept alongside the total EBOS computes from the lines, so a mismatch
-- surfaces as a reconciliation warning instead of being silently
-- overwritten by whichever figure we happened to trust.
-- ---------------------------------------------------------------------

alter table public.sales_orders
  add column order_time time,
  add column channel text,
  add column branch text,
  add column customer_id uuid references public.customers (id) on delete set null,
  add column promotion_id text,
  add column shipping_charge_incvat numeric(14,2) not null default 0,
  add column coupon_discount_incvat numeric(14,2) not null default 0,
  add column platform_discount_incvat numeric(14,2) not null default 0,
  add column member_discount_incvat numeric(14,2) not null default 0,
  add column point_discount_incvat numeric(14,2) not null default 0,
  add column point_redeem integer not null default 0,
  add column grand_total_incvat numeric(14,2);

create index idx_sales_orders_channel on public.sales_orders (company_id, channel);
create index idx_sales_orders_customer on public.sales_orders (company_id, customer_id);
create index idx_sales_orders_promotion on public.sales_orders (company_id, promotion_id);

-- ---------------------------------------------------------------------
-- Sales order lines — VAT basis flip + line-level price detail.
--
-- The rename is done as add-convert-drop rather than a bare ALTER so the
-- conversion of existing ex-VAT rows is explicit and reviewable.
-- ---------------------------------------------------------------------

alter table public.sales_order_lines
  add column unit_price_incvat numeric(14,2),
  add column rrp_price_incvat numeric(14,2),
  add column product_discount_incvat numeric(14,2) not null default 0;

-- Existing rows were stored ex-VAT; bring them onto the new basis.
update public.sales_order_lines
  set unit_price_incvat = round(unit_price_exvat * 1.07, 2)
  where unit_price_incvat is null;

alter table public.sales_order_lines
  alter column unit_price_incvat set not null,
  add constraint sales_order_lines_unit_price_incvat_check check (unit_price_incvat >= 0),
  add constraint sales_order_lines_rrp_price_incvat_check check (rrp_price_incvat is null or rrp_price_incvat >= 0),
  add constraint sales_order_lines_product_discount_check check (product_discount_incvat >= 0),
  drop column unit_price_exvat;

-- ---------------------------------------------------------------------
-- RLS for the new table — same company-scoped pattern as everything else.
-- ---------------------------------------------------------------------

alter table public.customers enable row level security;

create policy "member full access to own customers" on public.customers
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));
