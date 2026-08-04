-- EBOS — Ingestion migration: the shared spine every Execution input feeds.
-- Run after schema-commerce.sql in the Supabase SQL Editor.
-- Mirrors src/lib/supabase/database.types.ts — keep both in sync.
--
-- Design: manual entry, CSV upload, Google Sheets sync, the inbound API and
-- (later) POS/Meta/LINE connectors are all just *producers*. They each
-- normalise to the same row shape and write through the same service, so
-- adding a source later is configuration rather than a new pipeline.

-- ---------------------------------------------------------------------
-- data_connections — one row per configured input.
-- `stream` is what business data arrives (sales, ad spend, …).
-- `method` is how it arrives. `config` holds method-specific settings
-- (e.g. { "csvUrl": "https://docs.google.com/…/pub?output=csv" }) and is
-- deliberately schemaless so a new connector needs no migration.
-- ---------------------------------------------------------------------

create table public.data_connections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  stream text not null check (stream in (
    'sales_record', 'purchasing', 'inventory_adjustment',
    'online_ad', 'social_media', 'customer_service'
  )),
  method text not null check (method in (
    'manual', 'csv', 'google_sheet', 'api', 'pos', 'meta', 'line'
  )),
  name text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'error')),
  config jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- api_keys — credentials for the inbound ingest API.
-- Only the SHA-256 hash is stored; the plaintext key is shown to the user
-- exactly once at creation and is unrecoverable afterwards. `key_prefix`
-- is the non-secret leading fragment, kept so the UI can identify a key
-- in a list without holding the secret.
-- ---------------------------------------------------------------------

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ingestion_runs — append-only audit of every import attempt, whatever
-- the method. Gives the Data sources page an honest "last sync" history
-- and makes a failed overnight sheet sync visible rather than silent.
-- ---------------------------------------------------------------------

create table public.ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  connection_id uuid references public.data_connections (id) on delete set null,
  stream text not null,
  method text not null,
  rows_received integer not null default 0,
  rows_imported integer not null default 0,
  rows_failed integer not null default 0,
  error text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------

create index idx_data_connections_company on public.data_connections (company_id, stream);
create index idx_api_keys_company on public.api_keys (company_id) where revoked_at is null;
create index idx_api_keys_hash on public.api_keys (key_hash);
create index idx_ingestion_runs_company on public.ingestion_runs (company_id, created_at desc);

-- ---------------------------------------------------------------------
-- RLS — same company-scoped pattern as every other table.
--
-- Note the inbound API (/api/v1/ingest/*) does NOT rely on these: an
-- external caller has no auth.uid(), so that route authenticates the API
-- key with the service role and scopes writes to the resolved company_id
-- in application code instead.
-- ---------------------------------------------------------------------

alter table public.data_connections enable row level security;
alter table public.api_keys enable row level security;
alter table public.ingestion_runs enable row level security;

create policy "member full access to own data_connections" on public.data_connections
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own api_keys" on public.api_keys
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));

create policy "member full access to own ingestion_runs" on public.ingestion_runs
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));
