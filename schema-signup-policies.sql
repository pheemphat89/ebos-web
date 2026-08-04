-- Follow-up to schema.sql: lets a newly signed-up user create their own
-- company + membership row (self-serve provisioning on first dashboard
-- visit — see requireDashboardSession). schema.sql only granted SELECT,
-- so without these, RLS silently blocks the insert.

create policy "authenticated users can create a company" on public.companies
  for insert with check (auth.uid() is not null);

create policy "user can create own membership row" on public.user_company_roles
  for insert with check (user_id = auth.uid());
