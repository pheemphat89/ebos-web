-- EBOS — Sprint 3 schema (core entities only: Company, Brand, Branch,
-- User↔Company membership). Mirrors src/lib/supabase/database.types.ts —
-- if you change one, change the other, they must not drift.
--
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query).

create extension if not exists "pgcrypto";

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan_id text not null default 'ant' check (plan_id in ('ant', 'bee', 'bever')),
  plan_started_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active', 'frozen')),
  created_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active', 'frozen')),
  created_at timestamptz not null default now()
);

-- role_id is a free-text slug for now ("owner") — a real `roles` table is
-- deferred until Role Permission (future phase, see PRD.md).
create table public.user_company_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  role_id text not null default 'owner',
  primary key (user_id, company_id)
);

-- Read model behind the dashboard's brand/user/branch limit bars — see
-- access-control.service.ts (remainingSeats). Counts users via
-- user_company_roles rather than auth.users directly, since membership
-- (not existence of an auth account) is what defines "used" seats.
create view public.v_company_usage as
select
  c.id as company_id,
  (select count(*) from public.brands b where b.company_id = c.id) as brands,
  (select count(*) from public.user_company_roles r where r.company_id = c.id) as users,
  (select count(*) from public.branches br where br.company_id = c.id) as branches
from public.companies c;

-- Row-Level Security: every table is scoped to companies the signed-in
-- user has a membership row for. This is what makes "WHERE company_id = ..."
-- enforced by Postgres itself rather than trusted application code — see
-- architecture.md, multi-tenancy section.
alter table public.companies enable row level security;
alter table public.brands enable row level security;
alter table public.branches enable row level security;
alter table public.user_company_roles enable row level security;

create policy "member can read own company" on public.companies
  for select using (
    id in (select company_id from public.user_company_roles where user_id = auth.uid())
  );

create policy "member can read own brands" on public.brands
  for select using (
    company_id in (select company_id from public.user_company_roles where user_id = auth.uid())
  );

create policy "member can read own branches" on public.branches
  for select using (
    company_id in (select company_id from public.user_company_roles where user_id = auth.uid())
  );

create policy "member can read own membership rows" on public.user_company_roles
  for select using (user_id = auth.uid());
