-- EBOS — P&L classification. Run after schema-05-purchasing.sql.
--
-- RE-RUNNABLE and NON-DESTRUCTIVE. No table is created, dropped or
-- truncated here: everything the P&L reports already exists. What is
-- missing is the one fact nothing in schema-01 records — WHICH LINE OF
-- THE P&L each cost centre belongs on.
--
-- Without it the report has to guess from the code, and a guess is fine
-- for the nine cost centres the seed ships with and useless the moment
-- somebody adds a tenth. The application does still fall back to that
-- guess when this file has not been run, so the P&L renders either way;
-- running this file is what makes the classification EDITABLE DATA rather
-- than a hard-coded list nobody outside the source tree can change.
--
-- ---------------------------------------------------------------------
-- Why a group and not just cost_centers.kind
--
-- kind answers "does this add to revenue or subtract from it", which is
-- enough for a total and not enough for a P&L. Marketing, warehouse and
-- office rent are all `expense`, and they sit on three different lines
-- that three different people are answerable for. Gross profit needs COGS
-- separated from every other cost; EBITDA needs depreciation, interest
-- and tax separated from operating costs. That is the whole distinction
-- this column carries.
-- ---------------------------------------------------------------------

alter table public.cost_centers add column if not exists pnl_group text;

-- `add constraint if not exists` does not exist in Postgres, hence the
-- catalogue check. Named explicitly so this stays idempotent.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'cost_centers_pnl_group_valid'
  ) then
    alter table public.cost_centers
      add constraint cost_centers_pnl_group_valid check (
        pnl_group is null or pnl_group in (
          'revenue', 'cogs', 'marketing', 'operation', 'warehouse',
          'depreciation', 'finance', 'tax'
        )
      );
  end if;
end
$$;

comment on column public.cost_centers.pnl_group is
  'Which line of the P&L this cost centre rolls up to. Null falls back to a '
  'code-based default in the application. Order of the statement: revenue, '
  'cogs, then the three operating groups (marketing, operation, warehouse) '
  'which together produce EBITDA, then depreciation, finance and tax which '
  'bridge EBITDA down to net profit.';

-- ---------------------------------------------------------------------
-- Backfill.
--
-- `where pnl_group is null` so a re-run never overwrites a classification
-- somebody has changed by hand. Logistics maps to `warehouse`: in this
-- business the same cost centre carries storage and outbound delivery,
-- and splitting them would create a line with nothing posted to it.
--
-- The final `else` is the honest answer for a cost centre this file has
-- never heard of — an unclassified expense belongs in operating costs,
-- where it depresses EBITDA and net profit alike, rather than in COGS
-- where it would silently flatter gross margin.
-- ---------------------------------------------------------------------

update public.cost_centers
set pnl_group = case code
  when 'CC-R-ONL'  then 'revenue'
  when 'CC-R-RTL'  then 'revenue'
  when 'CC-R-WSL'  then 'revenue'
  when 'CC-E-COGS' then 'cogs'
  when 'CC-E-MKT'  then 'marketing'
  when 'CC-E-LOG'  then 'warehouse'
  when 'CC-E-PERS' then 'operation'
  when 'CC-E-RENT' then 'operation'
  when 'CC-E-ADM'  then 'operation'
  when 'CC-E-DEP'  then 'depreciation'
  when 'CC-E-FIN'  then 'finance'
  when 'CC-E-TAX'  then 'tax'
  else case when kind = 'revenue' then 'revenue' else 'operation' end
end
where pnl_group is null;

-- ---------------------------------------------------------------------
-- The three cost centres that make EBITDA mean something.
--
-- EBITDA is earnings BEFORE interest, tax, depreciation and amortisation.
-- With nowhere to post those four, EBITDA and net profit are the same
-- number printed twice — which reads as a working report and is in fact
-- a report that cannot tell you what it claims to.
--
-- They are created empty on purpose. Until someone posts a depreciation
-- schedule or a loan payment, EBITDA really does equal net profit, and
-- now the two lines say so for a reason the reader can see and act on.
--
-- `do nothing`, not `do update`: a second run must not reset a group
-- somebody re-pointed, and must not rename a cost centre they relabelled.
-- ---------------------------------------------------------------------

insert into public.cost_centers (code, name_en, name_th, kind, sort_order, pnl_group) values
  ('CC-E-DEP', 'Depreciation & Amortisation', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย', 'expense', 100, 'depreciation'),
  ('CC-E-FIN', 'Interest & Finance Cost',     'ดอกเบี้ยและค่าธรรมเนียมทางการเงิน', 'expense', 110, 'finance'),
  ('CC-E-TAX', 'Corporate Income Tax',        'ภาษีเงินได้นิติบุคคล',              'expense', 120, 'tax')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------
-- The lines each operating group is actually managed by.
--
-- schema-01 ships one cost centre per group — 'Marketing', 'Logistics' —
-- which is enough to total and useless to act on. Nobody can do anything
-- with "marketing was over budget"; they can do something with "agency
-- fees were over and online ad spend was under".
--
-- THE ORIGINAL COST CENTRES ARE KEPT, not renamed and not merged away.
-- Every expense and plan line already posted points at them, and expenses
-- reference cost_centers with `on delete restrict` precisely so history
-- cannot be silently detached from what it was filed under. They stay as
-- the first line of their group, holding what was booked before the split
-- existed; new spend goes to the specific line.
--
-- sort_order slots the new lines directly under the one they subdivide,
-- so the statement reads in the order somebody would say it out loud.
-- ---------------------------------------------------------------------

insert into public.cost_centers (code, name_en, name_th, kind, sort_order, pnl_group) values
  -- Marketing
  ('CC-E-MKT-AD',  'Online Advertising',   'โฆษณาออนไลน์',            'expense', 71, 'marketing'),
  ('CC-E-MKT-PRM', 'Premium & Giveaways',  'ของแถมและของสมนาคุณ',      'expense', 72, 'marketing'),
  ('CC-E-MKT-AGY', 'Agency Fee',           'ค่าเอเจนซี่',              'expense', 73, 'marketing'),
  ('CC-E-MKT-COM', 'Paid Communication',   'ค่าสื่อสารการตลาด',        'expense', 74, 'marketing'),

  -- Warehouse
  ('CC-E-WH-WHS',  'Warehouse Cost',       'ค่าคลังสินค้า',            'expense', 81, 'warehouse'),
  ('CC-E-WH-STG',  'Storage Cost',         'ค่าจัดเก็บสินค้า',          'expense', 82, 'warehouse'),
  ('CC-E-WH-FUL',  'Fulfilment Cost',      'ค่าจัดเตรียมและแพ็คสินค้า',  'expense', 83, 'warehouse'),
  ('CC-E-WH-LMD',  'Last-mile Cost',       'ค่าจัดส่งช่วงสุดท้าย',       'expense', 84, 'warehouse'),
  ('CC-E-WH-TRN',  'Transportation Cost',  'ค่าขนส่ง',                'expense', 85, 'warehouse'),

  -- Operation
  ('CC-E-OPS-SW',  'Software & Subscriptions',    'ค่าซอฟต์แวร์และระบบ',      'expense', 91, 'operation'),
  ('CC-E-OPS-CMS', 'Commission Fee',              'ค่าคอมมิชชั่น',            'expense', 92, 'operation'),
  ('CC-E-OPS-PAY', 'Payment Gateway Fee',         'ค่าธรรมเนียมรับชำระเงิน',   'expense', 93, 'operation'),
  ('CC-E-OPS-EQP', 'Computer & Laptop Equipment', 'คอมพิวเตอร์และอุปกรณ์',     'expense', 94, 'operation')
on conflict (code) do nothing;

create index if not exists idx_cost_centers_pnl_group
  on public.cost_centers (pnl_group, sort_order);

-- ---------------------------------------------------------------------
-- Row-Level Security is unchanged.
--
-- cost_centers and plan_lines both already carry the member read / member
-- write / owner delete policies from schema-01, and the P&L writes only
-- to plan_lines. Adding a column does not need a new policy, and adding
-- one here would silently diverge from the loop that manages the rest.
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- Verification.
--
-- Expect 25 cost centres, none unclassified, and the groups spread as
-- revenue 3, cogs 1, marketing 5, operation 7, warehouse 6, and one each
-- of depreciation, finance and tax.
-- ---------------------------------------------------------------------

select
  pnl_group,
  count(*) as cost_centers,
  string_agg(code, ', ' order by sort_order) as codes
from public.cost_centers
group by pnl_group
order by min(sort_order);

select count(*) as unclassified
from public.cost_centers
where pnl_group is null;
