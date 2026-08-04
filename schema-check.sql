-- EBOS — migration status check. Safe to run any time; reads only.
--
-- Paste into the Supabase SQL Editor and Run. Each row says whether that
-- migration has been applied, by probing one object it is uniquely
-- responsible for creating. Run the missing ones IN THE ORDER LISTED —
-- later migrations alter tables that earlier ones create.
--
-- These migrations are NOT idempotent: run each exactly once. Re-running
-- one that already applied will error on a duplicate object.

with checks as (
  select 1 as ord, 'schema.sql' as migration,
         to_regclass('public.companies') is not null as applied,
         'core tenancy: companies, brands, branches, roles' as creates
  union all
  select 2, 'schema-modules.sql',
         to_regclass('public.products') is not null,
         'catalog: products, suppliers, product_costs'
  union all
  select 3, 'schema-catalog-v2.sql',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'products' and column_name = 'barcode'),
         'adds barcode, division, inventory_model, mfd, exp, launch_date'
  union all
  select 4, 'schema-plan-switch.sql',
         exists (select 1 from pg_policies
                 where schemaname = 'public' and tablename = 'companies'
                   and policyname = 'member can update own company'),
         'lets a company change its own plan'
  union all
  select 5, 'schema-signup-policies.sql',
         exists (select 1 from pg_policies
                 where schemaname = 'public' and tablename = 'companies'
                   and policyname = 'authenticated users can create a company'),
         'signup + first-visit auto-provisioning'
  union all
  select 6, 'schema-commerce.sql',
         to_regclass('public.sales_orders') is not null,
         'sales, purchasing, inventory ledger, campaigns'
  union all
  select 7, 'schema-ai-copilot.sql',
         to_regclass('public.agent_findings') is not null,
         'cached AI advisor findings'
  union all
  select 8, 'schema-ingestion.sql',
         to_regclass('public.data_connections') is not null,
         'ingestion spine: connections, API keys, run audit'
  union all
  select 9, 'schema-sales-record-v2.sql',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'sales_order_lines'
                   and column_name = 'unit_price_incvat'),
         'customers table, inc-VAT basis, channel/branch/discounts'
)
select
  ord as "#",
  migration,
  case when applied then '✅ applied' else '❌ MISSING — run this' end as status,
  creates as "what it adds"
from checks
order by ord;
