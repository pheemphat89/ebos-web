-- EBOS — Core schema. Run after schema-00-reset.sql, before schema-02-seed.sql.
--
-- RE-RUNNABLE. Every CREATE here is guarded, so applying this file twice
-- is harmless. One caveat that the guards cannot cover: `create table if
-- not exists` silently does NOTHING when a table of that name already
-- exists with a DIFFERENT shape. So if you edit a column in this file,
-- run schema-00-reset.sql first — otherwise the change appears to apply
-- and the old column is still there.
--
-- SINGLE TENANT. There is no company_id anywhere. EBOS v2 serves one
-- company, and authority is the role on public.user_roles (schema-auth.sql).
-- Adding a tenant column "just in case" would put a value on every row that
-- nothing sets and nothing reads — a column that is always the same is not
-- multi-tenancy, it is decoration.
--
-- MONEY BASIS. Sales are stored INC-VAT, purchases and costs EX-VAT.
-- That is not an inconsistency, it is where each number is authoritative:
-- a sale is what the customer actually paid (inc-VAT, and an inc-VAT
-- amount at 2dp has no exact ex-VAT twin — 100.00 inc is 93.4579... ex),
-- while a cost is what the supplier invoiced before VAT. Ex-VAT revenue is
-- derived at read time, never stored, so the stored figure always
-- multiplies back to the customer’s real grand total.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Membership helper.
--
-- Every policy below asks the same question: does the caller have a role
-- at all? Asking it once, here, means a change to what counts as a member
-- happens in one place instead of twenty. SECURITY DEFINER for the same
-- reason as current_user_role() — it reads user_roles, which is itself
-- under RLS.
-- ---------------------------------------------------------------------

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid())
$$;

revoke all on function public.is_member() from public;
grant execute on function public.is_member() to authenticated;

-- ---------------------------------------------------------------------
-- Reference data
--
-- Category, Division and Unit are tables rather than free text because the
-- Create Product screen offers them as dropdowns with an inline "+ add",
-- and a dropdown needs somewhere to read its options from. Free text would
-- give you "pcs", "Pcs" and "pieces" as three different units inside a
-- month, and every report grouped by unit would be wrong.
-- ---------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_th text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_th text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_th text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

-- Branches are a lookup, not a table of records, so the Sales Record’s
-- Branch ID is chosen rather than typed.
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_th text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- payment_terms_days lives here and NOT on the purchase order, because a
-- supplier’s terms are a property of the supplier. The PO screen shows it
-- read-only, pulled from this row — which is the only way the two can
-- never disagree.
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  contact_name text,
  phone text,
  email text,
  address text,
  tax_id text,
  payment_terms_days integer not null default 30 check (payment_terms_days >= 0),
  currency text not null default 'THB',
  register_date date not null default current_date,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

-- kind splits the P&L: "revenue" centres roll up to the top line,
-- "expense" centres to the cost lines. Budget and forecast both point
-- here, which is what lets one query put actual, forecast and budget on
-- the same row.
create table if not exists public.cost_centers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_th text not null,
  kind text not null check (kind in ('revenue', 'expense')),
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Products
--
-- rrp_price_incvat is the master price the Sales Record auto-fills a line
-- from; the seller may then key a different selling price, and the gap
-- between the two is the discount the reports measure.
--
-- is_premium marks giveaways. The dashboard’s "units sold" excludes them,
-- because counting a free tote bag as a unit sold inflates volume and
-- destroys average selling price.
-- ---------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  barcode text,
  model_name text not null,
  product_name text not null,
  description text,
  category_id uuid references public.categories (id) on delete restrict,
  division_id uuid references public.divisions (id) on delete restrict,
  unit_id uuid references public.units (id) on delete restrict,
  supplier_id uuid references public.suppliers (id) on delete set null,
  inventory_model text not null default 'FIFO'
    check (inventory_model in ('FIFO', 'FEFO', 'LIFO', 'AVERAGE')),
  rrp_price_incvat numeric(14, 2) not null default 0 check (rrp_price_incvat >= 0),
  standard_cost_exvat numeric(14, 2) not null default 0 check (standard_cost_exvat >= 0),
  reorder_point numeric(14, 2) not null default 0,
  mfd date,
  exp date,
  is_premium boolean not null default false,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A shelf life that ends before it starts is a typo, not a product.
  constraint products_exp_after_mfd check (exp is null or mfd is null or exp >= mfd)
);

create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_barcode on public.products (barcode);
create index if not exists idx_products_status on public.products (status, sku);

-- ---------------------------------------------------------------------
-- Customers
--
-- member_id is the natural key that links a sales order back to a person,
-- and is what RFM, LTV and repeat-rate reporting stand on. It is nullable
-- because walk-in customers genuinely have none; a partial unique index
-- keeps the many nulls from colliding while still forbidding two rows
-- claiming the same membership.
--
-- This table holds personal data. RLS gives access control, but PDPA
-- retention and deletion obligations are operational and are NOT solved
-- by a policy.
-- ---------------------------------------------------------------------

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  member_id text,
  name text not null,
  phone text,
  email text,
  tax_id text,
  branch_id uuid references public.branches (id) on delete set null,
  -- Two address fields, as specified: line 1 is house/village/unit,
  -- line 2 is soi/moo/street. Kept apart because Thai courier labels and
  -- e-invoices need them apart, and splitting one text field later is
  -- guesswork.
  addr_line1 text,
  addr_line2 text,
  subdistrict text,
  district text,
  province text,
  postcode text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_customers_member on public.customers (member_id)
  where member_id is not null;
create index if not exists idx_customers_name on public.customers (name);
create index if not exists idx_customers_phone on public.customers (phone);

-- ---------------------------------------------------------------------
-- Sales
--
-- Shipping and the four discount buckets are ORDER level: they arrive once
-- per order, not once per line, and splitting them across lines would
-- invent an allocation nobody asked for.
--
-- grand_total_incvat is what the SOURCE said the order came to. It is kept
-- next to the total EBOS computes from the lines rather than replacing it,
-- so a mismatch surfaces as a reconciliation warning instead of quietly
-- becoming whichever number we happened to trust.
-- ---------------------------------------------------------------------

create table if not exists public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  external_order_id text,
  order_date date not null,
  order_time time,
  channel text not null,
  branch_id uuid references public.branches (id) on delete set null,

  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null,
  customer_phone text,
  customer_tax_id text,
  member_id text,

  ship_line1 text,
  ship_line2 text,
  ship_subdistrict text,
  ship_district text,
  ship_province text,
  ship_postcode text,

  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned')),
  payment_method text,
  promotion_id text,
  tracking_no text,

  shipping_charge_incvat numeric(14, 2) not null default 0 check (shipping_charge_incvat >= 0),
  coupon_discount_incvat numeric(14, 2) not null default 0 check (coupon_discount_incvat >= 0),
  platform_discount_incvat numeric(14, 2) not null default 0 check (platform_discount_incvat >= 0),
  member_discount_incvat numeric(14, 2) not null default 0 check (member_discount_incvat >= 0),
  point_discount_incvat numeric(14, 2) not null default 0 check (point_discount_incvat >= 0),
  point_redeem integer not null default 0 check (point_redeem >= 0),
  grand_total_incvat numeric(14, 2),

  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sales_orders_date on public.sales_orders (order_date desc);
create index if not exists idx_sales_orders_status on public.sales_orders (status, order_date desc);
create index if not exists idx_sales_orders_channel on public.sales_orders (channel, order_date desc);
create index if not exists idx_sales_orders_customer on public.sales_orders (customer_id);

-- rrp_price_incvat is copied onto the line at the time of sale, not read
-- through to products. A price list changes; an invoice must not.
--
-- line_total_incvat is stored despite being qty x price minus discount,
-- because the spec puts a per-line grand total on the screen and because
-- rounding it once at entry is the only way the lines add up to the order
-- total the customer was charged.
create table if not exists public.sales_order_lines (
  id uuid primary key default gen_random_uuid(),
  sales_order_id uuid not null references public.sales_orders (id) on delete cascade,
  line_no integer not null,
  product_id uuid references public.products (id) on delete restrict,
  sku text not null,
  product_name text not null,
  quantity numeric(14, 2) not null check (quantity > 0),
  rrp_price_incvat numeric(14, 2) not null default 0 check (rrp_price_incvat >= 0),
  unit_price_incvat numeric(14, 2) not null check (unit_price_incvat >= 0),
  product_discount_incvat numeric(14, 2) not null default 0 check (product_discount_incvat >= 0),
  line_total_incvat numeric(14, 2) not null check (line_total_incvat >= 0),
  unit_cost_exvat numeric(14, 2) not null default 0 check (unit_cost_exvat >= 0),
  unique (sales_order_id, line_no)
);

create index if not exists idx_sales_order_lines_order on public.sales_order_lines (sales_order_id);
create index if not exists idx_sales_order_lines_product on public.sales_order_lines (product_id);

-- ---------------------------------------------------------------------
-- Purchasing
--
-- Two statuses, deliberately. po_status is the commercial state of the
-- document (drafted, sent, closed); receive_status is the physical state
-- of the goods. An ordered PO with nothing received and an ordered PO
-- half received are the same document in different warehouse realities,
-- and collapsing them into one field loses exactly the thing the receiving
-- clerk needs to act on.
--
-- Landed cost components sit on the header because freight and duty are
-- charged per shipment, then apportioned to lines by value at read time.
-- ---------------------------------------------------------------------

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_no text not null unique,
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  order_date date not null,
  expected_date date,
  received_date date,
  po_status text not null default 'draft'
    check (po_status in ('draft', 'ordered', 'closed', 'cancelled')),
  receive_status text not null default 'not_received'
    check (receive_status in ('not_received', 'partial', 'complete', 'over', 'short')),
  -- Snapshotted from the supplier at issue time. The screen shows the
  -- supplier master value read-only; this records what was actually agreed
  -- on the day, which is what an aged-payables run has to use.
  payment_terms_days integer not null default 30,
  currency text not null default 'THB',
  freight_cost_exvat numeric(14, 2) not null default 0 check (freight_cost_exvat >= 0),
  duty_cost_exvat numeric(14, 2) not null default 0 check (duty_cost_exvat >= 0),
  other_cost_exvat numeric(14, 2) not null default 0 check (other_cost_exvat >= 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_purchase_orders_date on public.purchase_orders (order_date desc);
create index if not exists idx_purchase_orders_supplier on public.purchase_orders (supplier_id);
create index if not exists idx_purchase_orders_receive on public.purchase_orders (receive_status);

create table if not exists public.purchase_order_lines (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  line_no integer not null,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity_ordered numeric(14, 2) not null check (quantity_ordered > 0),
  quantity_received numeric(14, 2) not null default 0 check (quantity_received >= 0),
  unit_cost_exvat numeric(14, 2) not null check (unit_cost_exvat >= 0),
  unique (purchase_order_id, line_no)
);

create index if not exists idx_purchase_order_lines_order on public.purchase_order_lines (purchase_order_id);
create index if not exists idx_purchase_order_lines_product on public.purchase_order_lines (product_id);

-- ---------------------------------------------------------------------
-- Inventory — append-only ledger.
--
-- Stock on hand is sum(quantity_delta); nothing is updated or deleted.
-- A stored on-hand column would need every write path to remember to
-- maintain it, and the first one that forgets makes the number a lie with
-- no way to find out when it started lying. A ledger can always be
-- re-derived and always explains itself.
-- ---------------------------------------------------------------------

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  moved_at date not null default current_date,
  movement_type text not null
    check (movement_type in ('opening', 'purchase', 'sale', 'adjustment', 'return')),
  quantity_delta numeric(14, 2) not null,
  unit_cost_exvat numeric(14, 2) not null default 0,
  reference text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_movements_product on public.inventory_movements (product_id, moved_at);

-- ---------------------------------------------------------------------
-- Expenses
--
-- Stored ex-VAT with the VAT shown separately, because input VAT is
-- reclaimable and therefore is not an expense. Folding it into the amount
-- would overstate every cost line by up to 7%.
-- ---------------------------------------------------------------------

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  doc_no text not null unique,
  expense_date date not null,
  cost_center_id uuid not null references public.cost_centers (id) on delete restrict,
  supplier_id uuid references public.suppliers (id) on delete set null,
  description text not null,
  amount_exvat numeric(14, 2) not null check (amount_exvat >= 0),
  vat_amount numeric(14, 2) not null default 0 check (vat_amount >= 0),
  status text not null default 'posted' check (status in ('draft', 'posted', 'void')),
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_date on public.expenses (expense_date desc);
create index if not exists idx_expenses_cost_center on public.expenses (cost_center_id, expense_date);

-- ---------------------------------------------------------------------
-- AR / AP
--
-- One table, split by `kind`, because a receivable and a payable differ
-- only in which direction the money moves. Two near-identical tables would
-- mean writing every ageing query twice and fixing every bug twice.
--
-- outstanding is generated, not stored: it is amount minus paid_amount by
-- definition, and a definition that a write path can get wrong is a bug
-- waiting for its first Monday morning.
-- ---------------------------------------------------------------------

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ar', 'ap')),
  doc_no text not null unique,
  issue_date date not null,
  due_date date not null,
  counterparty text not null,
  channel text,
  sales_order_id uuid references public.sales_orders (id) on delete set null,
  purchase_order_id uuid references public.purchase_orders (id) on delete set null,
  expense_id uuid references public.expenses (id) on delete set null,
  amount numeric(14, 2) not null check (amount >= 0),
  paid_amount numeric(14, 2) not null default 0 check (paid_amount >= 0),
  outstanding numeric(14, 2) generated always as (amount - paid_amount) stored,
  status text not null default 'open' check (status in ('open', 'partial', 'paid', 'overdue', 'void')),
  note text,
  created_at timestamptz not null default now(),
  constraint ledger_entries_paid_not_over check (paid_amount <= amount),
  -- A due date before the issue date makes every ageing bucket meaningless.
  constraint ledger_entries_due_after_issue check (due_date >= issue_date)
);

create index if not exists idx_ledger_entries_kind on public.ledger_entries (kind, due_date);
create index if not exists idx_ledger_entries_status on public.ledger_entries (kind, status, due_date);

-- ---------------------------------------------------------------------
-- Plan lines — budget and forecast in one table.
--
-- Same shape, same grain, same consumers; the only difference is which
-- scenario you are looking at. Keeping them together is what lets the
-- dashboard’s revenue chart fall back actual -> forecast -> budget with a
-- single query instead of three joined ones.
-- ---------------------------------------------------------------------

create table if not exists public.plan_lines (
  id uuid primary key default gen_random_uuid(),
  scenario text not null check (scenario in ('budget', 'forecast')),
  year integer not null check (year between 2000 and 2100),
  month integer not null check (month between 1 and 12),
  cost_center_id uuid not null references public.cost_centers (id) on delete cascade,
  amount numeric(14, 2) not null default 0,
  note text,
  created_at timestamptz not null default now(),
  unique (scenario, year, month, cost_center_id)
);

create index if not exists idx_plan_lines_period on public.plan_lines (year, month, scenario);

-- ---------------------------------------------------------------------
-- Settings — the configurable thresholds the dashboard reads.
--
-- Key/value rather than columns, because these are tuning knobs that get
-- added one at a time; a new threshold should not need a migration.
-- ---------------------------------------------------------------------

create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  description text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row-Level Security
--
-- Read: any member. Write: any member. Delete: owner only.
--
-- The finer per-screen authority (Staff enters, Manager plans, Owner
-- configures) is enforced by requireGroup() in src/lib/session.ts. RLS
-- here is the floor, not the ceiling: it guarantees that a caller with no
-- role row sees nothing at all, which is the part application code cannot
-- be trusted to remember on every query.
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'categories', 'divisions', 'units', 'branches', 'suppliers', 'cost_centers',
    'products', 'customers',
    'sales_orders', 'sales_order_lines',
    'purchase_orders', 'purchase_order_lines',
    'inventory_movements', 'expenses', 'ledger_entries', 'plan_lines',
    'app_settings'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);

    -- Dropped before created so this file can be re-run. CREATE POLICY has
    -- no IF NOT EXISTS, so without these a second run aborts on the first
    -- table — which is how a single failure elsewhere turns into a file
    -- that can never be applied again.
    execute format('drop policy if exists "member reads %1$s" on public.%1$I', t);
    execute format('drop policy if exists "member inserts %1$s" on public.%1$I', t);
    execute format('drop policy if exists "member updates %1$s" on public.%1$I', t);
    execute format('drop policy if exists "owner deletes %1$s" on public.%1$I', t);

    execute format(
      'create policy "member reads %1$s" on public.%1$I for select using (public.is_member())', t);
    execute format(
      'create policy "member inserts %1$s" on public.%1$I for insert with check (public.is_member())', t);
    execute format(
      'create policy "member updates %1$s" on public.%1$I for update using (public.is_member()) with check (public.is_member())', t);
    execute format(
      'create policy "owner deletes %1$s" on public.%1$I for delete using (public.current_user_role() = ''owner'')', t);
  end loop;
end
$$;

-- Confirms the shape landed. Expect 17 tables, each with 4 policies.
select c.relname as table_name, count(p.polname) as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and c.relkind = 'r'
group by c.relname
order by c.relname;
