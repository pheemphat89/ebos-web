-- EBOS — Authority. Run this in the Supabase SQL Editor.
--
-- Moves the role from a client-writable cookie into the database, keyed to
-- the authenticated user. Until this runs, the role in the app is a UI
-- convenience that anyone can edit in devtools; after it runs, it is a
-- fact the client cannot forge.

-- ---------------------------------------------------------------------
-- user_roles — one row per user.
-- ---------------------------------------------------------------------

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('staff', 'manager', 'owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- current_user_role()
--
-- SECURITY DEFINER on purpose. The policies below need to ask "is the
-- caller an owner?", and that answer lives in user_roles itself — asking
-- it through a normal query inside a user_roles policy would re-enter the
-- same policy and recurse until Postgres aborts. A definer function runs
-- with the owner's rights, bypassing RLS, which breaks the cycle.
--
-- search_path is pinned so the function cannot be hijacked by a caller
-- putting a malicious `user_roles` earlier on their own search path.
-- ---------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.user_roles where user_id = auth.uid()
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

-- ---------------------------------------------------------------------
-- RLS
--
-- Everyone may read their own role — the app needs it on every page load.
-- Only an owner may read everyone's, or change anyone's.
-- ---------------------------------------------------------------------

alter table public.user_roles enable row level security;

drop policy if exists "read own role" on public.user_roles;
create policy "read own role" on public.user_roles
  for select
  using (user_id = auth.uid());

drop policy if exists "owner reads all roles" on public.user_roles;
create policy "owner reads all roles" on public.user_roles
  for select
  using (public.current_user_role() = 'owner');

drop policy if exists "owner writes roles" on public.user_roles;
create policy "owner writes roles" on public.user_roles
  for all
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

-- ---------------------------------------------------------------------
-- Seed: pheemphat.ti@gmail.com as owner.
--
-- Looked up by email rather than a pasted UUID so this stays readable and
-- cannot silently target the wrong account. Idempotent — re-running it
-- re-asserts owner rather than failing.
--
-- Note the bootstrap problem this solves: the "owner writes roles" policy
-- requires an existing owner, so the very first owner cannot be created
-- through the app. It has to be inserted here, with SQL-editor privileges.
-- ---------------------------------------------------------------------

insert into public.user_roles (user_id, role)
select id, 'owner'
from auth.users
where lower(email) = lower('pheemphat.ti@gmail.com')
on conflict (user_id) do update
  set role = 'owner',
      updated_at = now();

-- Confirms the seed landed. Expect exactly one row.
select u.email, r.role, r.updated_at
from public.user_roles r
join auth.users u on u.id = r.user_id
where lower(u.email) = lower('pheemphat.ti@gmail.com');
