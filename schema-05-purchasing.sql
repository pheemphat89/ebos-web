-- EBOS — Purchasing. Run after schema-04-psi.sql.
--
-- RE-RUNNABLE and NON-DESTRUCTIVE. Like schema-04 this file never
-- truncates: it holds what people recorded about deliveries, and a
-- receiving history that disappears when someone re-applies the schema is
-- worse than none at all.
--
-- WHAT IS ALREADY HERE AND WHAT IS NEW
--
-- purchase_orders and purchase_order_lines exist in schema-01-core.sql,
-- with the two statuses and quantity_received the receiving screen needs.
-- Nothing about them changes. This file adds the two things a purchase
-- order cannot record on its own:
--
--   * what went BACK to the supplier, and why
--   * what people said about it along the way
--
-- Both are separate tables rather than columns. A return is an event with
-- its own date, quantity and reason, and there can be several against one
-- delivery; flattening that into a returned_quantity column would keep the
-- number and throw away every fact that explains it.

-- ---------------------------------------------------------------------
-- Returns to the supplier
--
-- Recorded per LINE, not per order. "We sent back 12" is only actionable
-- if it says 12 of what, and a claim against a supplier is settled line by
-- line at the price on that line.
--
-- quantity_received on the line is deliberately NOT reduced when goods go
-- back. What arrived, arrived — that is what the delivery note said and
-- what the supplier will invoice. The return is a second event that nets
-- the stock back out. Editing the receipt instead would leave no trace
-- that anything was ever wrong, which is precisely the thing a claim
-- needs to prove.
-- ---------------------------------------------------------------------

create table if not exists public.purchase_returns (
  id uuid primary key default gen_random_uuid(),
  return_no text not null unique,
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  purchase_order_line_id uuid not null references public.purchase_order_lines (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,

  quantity numeric(14, 2) not null check (quantity > 0),
  -- Snapshotted from the line at the time of the return. The line cost can
  -- be corrected later; the credit being claimed is the price that was
  -- actually agreed on the day the goods went back.
  unit_cost_exvat numeric(14, 2) not null default 0 check (unit_cost_exvat >= 0),

  reason text not null check (
    reason in ('damaged', 'wrong_item', 'quality', 'expired', 'over_delivery', 'other')
  ),
  note text,
  return_date date not null default current_date,

  -- raised: recorded here. sent: physically gone back. credited: the
  -- supplier has issued a credit note. rejected: they refused it, which is
  -- a real outcome and has to be recordable or people stop using the
  -- screen and go back to email.
  status text not null default 'raised'
    check (status in ('raised', 'sent', 'credited', 'rejected')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_purchase_returns_order on public.purchase_returns (purchase_order_id);
create index if not exists idx_purchase_returns_line on public.purchase_returns (purchase_order_line_id);
create index if not exists idx_purchase_returns_product on public.purchase_returns (product_id);
create index if not exists idx_purchase_returns_date on public.purchase_returns (return_date desc);

-- ---------------------------------------------------------------------
-- Comments
--
-- Append-only. The purchase order already has a `note` field, and a note
-- is the wrong shape for this: the buyer who wrote "supplier confirmed
-- Friday" and the storeman who later writes "two cartons crushed" are not
-- editing one sentence, they are having a conversation across a fortnight.
-- One field means the second person deletes the first person.
--
-- author_email is stored alongside author_id because auth.users is not
-- readable through PostgREST under these policies, so a join to resolve a
-- name at read time is not available. The address is captured at write
-- time from the session. It is a snapshot: if someone changes their email
-- later, old comments keep the address that wrote them, which is the
-- correct behaviour for a record of who said what and when.
-- ---------------------------------------------------------------------

create table if not exists public.purchase_order_comments (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  body text not null check (length(btrim(body)) > 0),
  -- Set null rather than cascade: deleting a user must not delete the
  -- record of a delivery problem they reported.
  author_id uuid references auth.users (id) on delete set null,
  author_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_po_comments_order
  on public.purchase_order_comments (purchase_order_id, created_at);

-- ---------------------------------------------------------------------
-- Row-Level Security — same shape as the rest of the schema.
--
-- Read, insert and update for any member; delete for the owner. Comments
-- get the same treatment as everything else: a member can correct a typo,
-- and only an owner can remove the record entirely.
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['purchase_returns', 'purchase_order_comments']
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
-- Verification. Expect 4 policies on each of the two tables, and zero
-- rows on a first run.
-- ---------------------------------------------------------------------

select
  (select count(*) from public.purchase_returns) as returns,
  (select count(*) from public.purchase_order_comments) as comments,
  (select count(*) from pg_policy p
     join pg_class c on c.oid = p.polrelid
    where c.relname in ('purchase_returns', 'purchase_order_comments')) as policies;
