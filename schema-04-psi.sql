-- EBOS — PSI. Run after schema-03-seed-transactions.sql.
--
-- RE-RUNNABLE, and NON-DESTRUCTIVE. Unlike the seed files this one does
-- not truncate: it holds the numbers a planner typed by hand, and a plan
-- that vanishes when someone re-applies the schema is worse than no plan.
--
-- WHAT PSI READS AND WHAT IT STORES
--
-- Purchase, Sale and Inventory are already recorded elsewhere — in
-- purchase_order_lines, sales_order_lines and inventory_movements. None of
-- that is copied here. The PSI report derives every ACTUAL figure from
-- those tables at read time, so it can never disagree with the modules
-- that own them.
--
-- What is genuinely new is the part no transaction can supply: what the
-- planner INTENDS to buy and sell in weeks that have not happened yet, and
-- the thresholds that turn a stock level into a recommendation. That is
-- the whole of this file — two tables, both small.

-- ---------------------------------------------------------------------
-- Category KPI thresholds
--
-- Keyed by category rather than by product, because that is the level a
-- human can actually maintain. Ten products is a form; a thousand is a
-- spreadsheet nobody updates, and a stale threshold produces confident
-- wrong advice. A category groups products that sell and spoil alike, so
-- one row governs them all.
--
-- Cover is measured in WEEKS OF SALES, not units. "Order when stock drops
-- below 40" means nothing without knowing how fast 40 leaves the shelf;
-- "order when less than two weeks remain" is the same sentence for a
-- product that sells 3 a week and one that sells 3,000.
--
-- exp_alert_days is the shelf-life side of the same question: stock that
-- will expire before it can be sold is not stock, and ordering more of it
-- makes the loss bigger.
-- ---------------------------------------------------------------------

create table if not exists public.psi_category_settings (
  category_id uuid primary key references public.categories (id) on delete cascade,

  -- Below this many weeks of cover: Order Now.
  min_cover_weeks numeric(6, 2) not null default 2 check (min_cover_weeks >= 0),
  -- Below this many: Order Soon. This is the KPI the buyer aims at.
  target_cover_weeks numeric(6, 2) not null default 4 check (target_cover_weeks > 0),
  -- Above this many: Over. Capital sitting still is a cost, not a comfort.
  over_cover_weeks numeric(6, 2) not null default 10 check (over_cover_weeks > 0),
  -- Stock whose EXP falls inside this window: Expire Soon.
  exp_alert_days integer not null default 60 check (exp_alert_days >= 0),

  updated_at timestamptz not null default now(),

  -- The three bands have to be in order or the status rules contradict
  -- each other — a product could be simultaneously under-stocked and
  -- over-stocked, and whichever test ran first would win silently.
  constraint psi_cover_bands_ordered check (
    min_cover_weeks <= target_cover_weeks and target_cover_weeks < over_cover_weeks
  )
);

-- Every category starts with defaults, so the report has thresholds for a
-- category the moment it is created rather than falling back to a constant
-- buried in the application. on conflict do nothing keeps hand-tuned rows.
insert into public.psi_category_settings (category_id)
select id from public.categories
on conflict (category_id) do nothing;

-- ---------------------------------------------------------------------
-- The weekly plan
--
-- One row per product per week, and ONLY for weeks a human has touched.
-- Pre-creating 33 weeks x 10 products would fill the table with zeroes
-- that are indistinguishable from a deliberate plan of zero, and the
-- report could no longer tell "nobody has planned this" from "planned
-- nothing" — which are different recommendations.
--
-- week_start is the Monday. The constraint is not decoration: the grid,
-- the importer and the PO draft all compute week boundaries independently,
-- and if any one of them ever disagrees about where a week begins, the
-- rows silently stop lining up in the column they belong to. Postgres
-- refusing the insert is how that bug gets found in a second rather than
-- in a quarter-end review.
--
-- purchase_order_id is the link the spec asks for in both directions. Set
-- when a planned purchase has been turned into a PO draft: from then on
-- the PO supplies the number and planned_purchase is only kept as a record
-- of what was originally intended. Nulled by on delete set null if the PO
-- is deleted, at which point the plan becomes live again — which is the
-- honest outcome, since a deleted PO delivers nothing.
-- ---------------------------------------------------------------------

create table if not exists public.psi_plan_weeks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  week_start date not null,

  planned_purchase numeric(14, 2) not null default 0 check (planned_purchase >= 0),
  planned_sale numeric(14, 2) not null default 0 check (planned_sale >= 0),

  purchase_order_id uuid references public.purchase_orders (id) on delete set null,

  note text,
  updated_at timestamptz not null default now(),

  unique (product_id, week_start),
  constraint psi_plan_week_starts_monday check (extract(isodow from week_start) = 1)
);

create index if not exists idx_psi_plan_weeks_week on public.psi_plan_weeks (week_start);
create index if not exists idx_psi_plan_weeks_product on public.psi_plan_weeks (product_id);
create index if not exists idx_psi_plan_weeks_po on public.psi_plan_weeks (purchase_order_id);

-- ---------------------------------------------------------------------
-- Row-Level Security — same shape as schema-01-core.sql.
--
-- Read, insert and update for any member; delete for the owner. Repeated
-- here rather than folded into schema-01 so that this file stands alone
-- and can be applied to a database that already has the core schema.
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['psi_category_settings', 'psi_plan_weeks']
  loop
    execute format('alter table public.%I enable row level security', t);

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

-- ---------------------------------------------------------------------
-- Verification. Expect one settings row per category, 4 policies on each
-- of the two tables, and zero plan rows on a first run.
-- ---------------------------------------------------------------------

select
  (select count(*) from public.categories) as categories,
  (select count(*) from public.psi_category_settings) as kpi_rows,
  (select count(*) from public.psi_plan_weeks) as plan_rows,
  (select count(*) from pg_policy p
     join pg_class c on c.oid = p.polrelid
    where c.relname in ('psi_category_settings', 'psi_plan_weeks')) as policies;
