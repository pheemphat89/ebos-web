-- EBOS — plan switching. Run after previous migrations.
--
-- 1) Lets company members update their own company row (needed by the
--    Settings → Plan switcher). Billing enforcement is a future phase —
--    per the PRD, plan_id in companies is currently trusted as-is.

create policy "member can update own company" on public.companies
  for update
  using (id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (id in (select company_id from public.user_company_roles where user_id = auth.uid()));

-- 2) One-time: unlock every existing company to the Bever (Enterprise)
--    plan right now. After this, changing plans is done in Settings.

update public.companies set plan_id = 'bever';
