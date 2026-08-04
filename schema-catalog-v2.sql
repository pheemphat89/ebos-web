-- EBOS — catalog v2 migration: enterprise Product Master + Supplier fields.
-- Run after schema-modules.sql in the Supabase SQL Editor.
-- Mirrors src/lib/supabase/database.types.ts — keep both in sync.
--
-- Mandatory-ness of barcode / selling_price / supplier code is enforced at
-- the application layer (forms + import validation), not NOT NULL here,
-- because rows created before this migration have no values to backfill.

alter table public.products
  add column barcode text,
  add column division text,
  add column inventory_model text not null default 'FIFO'
    check (inventory_model in ('FIFO', 'FEFO', 'LIFO', 'AVERAGE')),
  add column mfd date,
  add column exp date,
  add column launch_date date,
  add column eol_date date;

alter table public.suppliers
  add column code text,
  add column register_date date not null default current_date;

-- Supplier codes are unique within a company once assigned; pre-migration
-- rows keep null until edited (partial index so nulls don't collide).
create unique index uq_suppliers_company_code
  on public.suppliers (company_id, code)
  where code is not null;

create index idx_products_barcode on public.products (company_id, barcode);
