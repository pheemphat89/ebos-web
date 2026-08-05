-- EBOS — Reset. Run this FIRST, and only once. Read before running.
--
-- WHY THIS EXISTS
--
-- The Supabase project still holds the tables of the previous EBOS
-- generation — the multi-tenant one built around `companies` and
-- `user_company_roles`. That code was replaced wholesale; nothing in the
-- current `src/` reads any of it. Every one of those tables carries a
-- `company_id` the new single-tenant schema has no way to populate, so
-- they cannot be reused, only worked around.
--
-- WHAT IT DESTROYS
--
-- Everything listed below, permanently. `cascade` also drops the policies,
-- indexes and views that hang off them. If any of these hold data you
-- still want, export it from the Table Editor BEFORE running this.
--
-- WHAT IT KEEPS
--
--   * auth.users          — your login is untouched
--   * public.user_roles   — your owner grant from schema-auth.sql survives
--
-- If you would rather keep the old tables, skip this file. Nothing in
-- schema-01-core.sql collides with them EXCEPT the seven names marked
-- below, which the new schema also uses; those must go either way.

-- Tables added after schema-01 (schema-04-psi.sql, schema-05-purchasing.sql).
-- Dropped first because they reference products and purchase_orders below.
-- Note that dropping a referenced table with `cascade` removes only the
-- foreign key, not the table holding it — so without these lines a reset
-- would leave them behind with their links quietly severed.
drop table if exists public.purchase_order_comments cascade;
drop table if exists public.purchase_returns cascade;
drop table if exists public.psi_plan_weeks cascade;
drop table if exists public.psi_category_settings cascade;

-- Names the new schema reuses — these must be dropped for schema-01 to run.
drop table if exists public.sales_order_lines cascade;
drop table if exists public.sales_orders cascade;
drop table if exists public.purchase_order_lines cascade;
drop table if exists public.purchase_orders cascade;
drop table if exists public.customers cascade;
drop table if exists public.products cascade;
drop table if exists public.suppliers cascade;

-- The rest of the previous generation. No current code path reads these.
drop table if exists public.product_costs cascade;
drop table if exists public.inventory_movements cascade;
drop table if exists public.marketing_campaigns cascade;
drop table if exists public.agent_findings cascade;
drop table if exists public.ingestion_runs cascade;
drop table if exists public.api_keys cascade;
drop table if exists public.data_connections cascade;

drop view if exists public.v_company_usage cascade;
drop table if exists public.user_company_roles cascade;
drop table if exists public.branches cascade;
drop table if exists public.brands cascade;
drop table if exists public.companies cascade;

-- Confirms nothing from the old generation is left behind.
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
