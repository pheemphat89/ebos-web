-- EBOS — Seed part 2: sales, purchasing, expenses, AR/AP, inventory.
-- Run after schema-02-seed-reference.sql. This is the last file.
--
-- 60 sales orders across January to July 2026, of which 55 are delivered,
-- carrying 100 line items between them.
--
-- Deliberately small: a demo dataset is read far more often than it is
-- generated, and the app loads a period in full. At this size every screen
-- is legible and every row can be checked by eye. The trade-off is that
-- month-on-month revenue is lumpy — with 6 to 11 orders a month, one large
-- basket moves the line. Volume climbs steadily; value does not.
--
-- Everything is derived from md5 through seed_int/seed_frac, so re-running
-- this file on a clean database reproduces the same 60 orders exactly.

-- Re-declared here as well as in schema-02 so this file stands alone: the
-- last statements drop them again, and a second run would otherwise fail
-- on a function that no longer exists.

create or replace function public.seed_int(seed text, n integer)
returns integer language sql immutable as $$
  select (('x' || substr(md5(seed), 1, 7))::bit(28)::int) % n
$$;

create or replace function public.seed_frac(seed text)
returns numeric language sql immutable as $$
  select (('x' || substr(md5(seed), 1, 7))::bit(28)::int)::numeric / 268435456
$$;

-- ---------------------------------------------------------------------
-- Clear what this file seeds, so it can be re-run.
--
-- DESTRUCTIVE — read before running. Order numbers are unique, so without
-- this a second run dies on a duplicate key partway through and rolls the
-- whole file back.
--
-- If you have entered real sales, do NOT run this file.
-- ---------------------------------------------------------------------

truncate table
  public.sales_orders,
  public.sales_order_lines,
  public.purchase_orders,
  public.purchase_order_lines,
  public.expenses,
  public.ledger_entries,
  public.inventory_movements
cascade;

-- ---------------------------------------------------------------------
-- Prerequisite check.
--
-- Every insert below INNER JOINs customers, products or branches. If
-- schema-02 has not been run, those joins match nothing and each insert
-- writes zero rows — WITHOUT raising an error. The file would report
-- success, the verification query at the bottom would print a wall of
-- zeroes, and the app would still be empty with nothing to point at.
--
-- Failing here, with the reason, is worth more than succeeding at nothing.
-- ---------------------------------------------------------------------

do $$
declare
  n_customers bigint;
  n_products  bigint;
  n_branches  bigint;
begin
  select count(*) into n_customers from public.customers;
  select count(*) into n_products  from public.products;
  select count(*) into n_branches  from public.branches;

  if n_customers = 0 or n_products = 0 or n_branches = 0 then
    raise exception
      'Run schema-02-seed-reference.sql first. customers=%, products=%, branches=% — every insert in this file joins to those tables, so it would write nothing and still report success.',
      n_customers, n_products, n_branches;
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- Sales order headers
--
-- Monthly counts are fixed (6 → 11) rather than random, because a growth
-- curve you can state is worth more in a demo than one you have to
-- discover. They sum to 60.
--
-- Status: every 12th order is not delivered, which lands exactly 5
-- non-delivered orders — one each of pending, processing, shipped,
-- cancelled and returned — and leaves 55 delivered. One of each is the
-- minimum that still lets every status filter return something; raise the
-- divisor if you want more of them.
-- ---------------------------------------------------------------------

with month_plan as (
  select
    m, n, dim,
    coalesce(sum(n) over (order by m rows between unbounded preceding and 1 preceding), 0) as prior
  from (values
    (1, 6, 31), (2, 7, 28), (3, 8, 31), (4, 9, 30),
    (5, 9, 31), (6, 10, 30), (7, 11, 31)
  ) as v(m, n, dim)
),
order_index as (
  select mp.m, mp.dim, mp.prior + k as i
  from month_plan mp
  cross join generate_series(1, mp.n) as k
),
customer_pool as (
  -- Ordered by member_id, then by phone for the walk-ins. Both are
  -- md5-derived, so the ranking is stable across runs — which is what
  -- keeps "customer 137" the same person every time.
  select id, row_number() over (order by member_id nulls last, phone) as rn, member_id, name, phone, tax_id,
         addr_line1, addr_line2, subdistrict, district, province, postcode
  from public.customers
)
insert into public.sales_orders (
  order_no, external_order_id, order_date, order_time, channel, branch_id,
  customer_id, customer_name, customer_phone, customer_tax_id, member_id,
  ship_line1, ship_line2, ship_subdistrict, ship_district, ship_province, ship_postcode,
  status, payment_method, promotion_id, tracking_no,
  shipping_charge_incvat, coupon_discount_incvat, platform_discount_incvat,
  member_discount_incvat, point_discount_incvat, point_redeem
)
select
  'SO-2026-' || lpad(oi.i::text, 5, '0'),
  case ch.channel
    when 'Shopee'       then 'SH-' || (700000 + public.seed_int('oxe' || oi.i, 299999))::text
    when 'Lazada'       then 'LZ-' || (500000 + public.seed_int('oxe' || oi.i, 299999))::text
    when 'TikTok Shop'  then 'TT-' || (100000 + public.seed_int('oxe' || oi.i, 299999))::text
    when 'LINE OA'      then 'LN-' || (30000  + public.seed_int('oxe' || oi.i, 69999))::text
  end,
  make_date(2026, oi.m, 1 + public.seed_int('odd' || oi.i, oi.dim)),
  make_time(8 + public.seed_int('oth' || oi.i, 14), public.seed_int('otm' || oi.i, 60), 0.0),
  ch.channel,
  br.id,
  cp.id,
  cp.name,
  cp.phone,
  cp.tax_id,
  cp.member_id,
  cp.addr_line1, cp.addr_line2, cp.subdistrict, cp.district, cp.province, cp.postcode,
  st.status,
  case
    when ch.channel = 'Retail Store' then (array['Cash', 'QR PromptPay', 'Credit Card'])[1 + public.seed_int('opm' || oi.i, 3)]
    when ch.channel in ('Shopee', 'Lazada', 'TikTok Shop') then (array['Marketplace Wallet', 'COD', 'Credit Card'])[1 + public.seed_int('opm' || oi.i, 3)]
    else (array['Bank Transfer', 'QR PromptPay', 'Credit Card'])[1 + public.seed_int('opm' || oi.i, 3)]
  end,
  case when public.seed_int('opz' || oi.i, 100) < 22
       then (array['PROMO-NEWYEAR', 'PROMO-SONGKRAN', 'PROMO-MIDYEAR', 'PROMO-FLASH', 'PROMO-BUNDLE'])[1 + public.seed_int('opq' || oi.i, 5)]
  end,
  case when st.status in ('shipped', 'delivered') and ch.channel <> 'Retail Store'
       then 'TH' || lpad(public.seed_int('otr' || oi.i, 1000000000)::text, 10, '0')
  end,
  -- Shipping is charged online and never in the shop.
  case when ch.channel = 'Retail Store' then 0
       else (array[0, 0, 0, 40, 50])[1 + public.seed_int('osh' || oi.i, 5)]::numeric end,
  case when public.seed_int('ocp' || oi.i, 100) < 12
       then (array[50, 100])[1 + public.seed_int('ocq' || oi.i, 2)]::numeric else 0 end,
  -- Platform subsidies exist only on the marketplaces that fund them.
  case when ch.channel in ('Shopee', 'Lazada', 'TikTok Shop') and public.seed_int('opd' || oi.i, 100) < 30
       then (30 + public.seed_int('ope' || oi.i, 51))::numeric else 0 end,
  case when cp.member_id is not null and public.seed_int('omd' || oi.i, 100) < 18
       then (20 + public.seed_int('ome' || oi.i, 31))::numeric else 0 end,
  case when cp.member_id is not null and public.seed_int('optd' || oi.i, 100) < 10
       then (public.seed_int('opt' || oi.i, 8) + 1) * 10.0 else 0 end,
  case when cp.member_id is not null and public.seed_int('optd' || oi.i, 100) < 10
       then (public.seed_int('opt' || oi.i, 8) + 1) * 100 else 0 end
from order_index oi
cross join lateral (
  select case
    when public.seed_int('och' || oi.i, 100) < 25 then 'Shopee'
    when public.seed_int('och' || oi.i, 100) < 45 then 'Lazada'
    when public.seed_int('och' || oi.i, 100) < 60 then 'TikTok Shop'
    when public.seed_int('och' || oi.i, 100) < 72 then 'Website'
    when public.seed_int('och' || oi.i, 100) < 90 then 'Retail Store'
    else 'LINE OA'
  end as channel
) ch
cross join lateral (
  select case
    when oi.i % 12 <> 0 then 'delivered'
    else (array['pending', 'processing', 'shipped', 'cancelled', 'returned'])[1 + ((oi.i / 12 - 1) % 5)]
  end as status
) st
join public.branches br
  on br.code = case when ch.channel = 'Retail Store'
                    then (array['BKK01', 'CNX01', 'PKT01'])[1 + public.seed_int('obr' || oi.i, 3)]
                    else 'HQ' end
join customer_pool cp on cp.rn = 1 + public.seed_int('ocu' || oi.i, 55);

-- ---------------------------------------------------------------------
-- Sales order lines
--
-- Line count is skewed low by raising a uniform draw to the power 10,
-- which gives a long tail rather than a flat spread: 42 orders have a
-- single line, 12 have two, and it thins out to one order of nine. Total
-- 100 lines, mean basket 1.7.
--
-- The exponent is what holds that total. A flat 1–9 draw would put the
-- mean at 5 and produce ~300 lines, and every AOV and units-sold figure
-- downstream would inherit the error.
--
-- Products within an order are stepped by a value coprime with 9, which
-- guarantees no order ever lists the same SKU twice.
--
-- rrp_price_incvat is the full price, unit_price_incvat what was actually
-- charged, and line_total_incvat the two multiplied out — the three
-- figures the spec asks to see on every line.
-- ---------------------------------------------------------------------

with sellable as (
  select id, sku, product_name, rrp_price_incvat, standard_cost_exvat,
         row_number() over (order by sku) as rn
  from public.products
  where is_premium = false
)
insert into public.sales_order_lines (
  sales_order_id, line_no, product_id, sku, product_name,
  quantity, rrp_price_incvat, unit_price_incvat, product_discount_incvat,
  line_total_incvat, unit_cost_exvat
)
select
  so.id, j, p.id, p.sku, p.product_name,
  q.qty, p.rrp_price_incvat, pr.price, 0,
  round(q.qty * pr.price, 2), p.standard_cost_exvat
from public.sales_orders so
cross join lateral (select substr(so.order_no, 9)::int as i) x
cross join lateral (
  select least(9, (1 + floor(9 * power(public.seed_frac('lin' || x.i), 10)))::int) as n
) nl
cross join generate_series(1, nl.n) as j
cross join lateral (
  select 1 + ((public.seed_int('opb' || x.i, 9)
               + (j - 1) * (array[1, 2, 4, 5, 7, 8])[1 + public.seed_int('ops' || x.i, 6)]) % 9) as pidx
) pk
join sellable p on p.rn = pk.pidx
cross join lateral (
  select least(5, (1 + floor(4 * power(public.seed_frac('oqt' || x.i || '-' || j), 2.2)))::int)::numeric as qty
) q
cross join lateral (
  select round(p.rrp_price_incvat * (1 - case
    when so.channel = 'Retail Store'
      then (array[0, 0, 0, 0.05, 0.10])[1 + public.seed_int('odc' || x.i || '-' || j, 5)]
      else (array[0, 0.05, 0.10, 0.15, 0.20])[1 + public.seed_int('odc' || x.i || '-' || j, 5)]
  end), 0) as price
) pr;

-- Free tote on roughly one order in twelve. Priced at zero on purpose:
-- it costs the business 45 baht and earns nothing, and only a zero-value
-- line makes that show up correctly in margin and in units sold.
with premium as (select id, sku, product_name, standard_cost_exvat from public.products where is_premium = true)
insert into public.sales_order_lines (
  sales_order_id, line_no, product_id, sku, product_name,
  quantity, rrp_price_incvat, unit_price_incvat, product_discount_incvat,
  line_total_incvat, unit_cost_exvat
)
select so.id, nl.n + 1, p.id, p.sku, p.product_name, 1, 0, 0, 0, 0, p.standard_cost_exvat
from public.sales_orders so
cross join lateral (select substr(so.order_no, 9)::int as i) x
cross join lateral (
  select least(9, (1 + floor(9 * power(public.seed_frac('lin' || x.i), 10)))::int) as n
) nl
cross join premium p
where public.seed_int('opr' || x.i, 12) = 0;

-- ---------------------------------------------------------------------
-- Order grand totals.
--
-- Written after the lines exist because it is the sum of them plus
-- shipping less the four order-level discounts. greatest(...,0) guards
-- the rare case where discounts exceed a very small basket.
-- ---------------------------------------------------------------------

update public.sales_orders so
set grand_total_incvat = greatest(
      0,
      round(t.line_sum
            + so.shipping_charge_incvat
            - so.coupon_discount_incvat
            - so.platform_discount_incvat
            - so.member_discount_incvat
            - so.point_discount_incvat, 2)
    )
from (
  select sales_order_id, sum(line_total_incvat) as line_sum
  from public.sales_order_lines
  group by sales_order_id
) t
where t.sales_order_id = so.id;

-- ---------------------------------------------------------------------
-- Purchase orders
--
-- 16 POs: two a month from January to July, plus two raised in August
-- that are still open. A replenishment PO covers the whole range a
-- supplier sells, which is how a small importer actually buys.
--
-- Receive status is spread on purpose so every branch of the variance
-- rule has data behind it: complete, partial, over-receipt and shortage.
-- ---------------------------------------------------------------------

with po_index as (
  select
    i,
    case when i <= 14 then 1 + (i - 1) / 2 else 8 end as m,
    -- Days in that actual month, not a flat 31.
    --
    -- A hardcoded 31 here is what produced `make_date(2026, 2, 29)` and
    -- aborted the whole file: February has 28 days in 2026, and April and
    -- June have 30. Deriving the length from the month itself is also
    -- leap-year correct, so changing the seed year cannot reintroduce this.
    case
      when i > 14 then 3   -- August POs deliberately land in the first 3 days
      else extract(day from (
        make_date(2026, 1 + (i - 1) / 2, 1) + interval '1 month - 1 day'
      ))::int
    end as dim
  from generate_series(1, 16) as i
),
po_shape as (
  select
    pi.i, pi.m,
    make_date(2026, pi.m, 1 + public.seed_int('pod' || pi.i, pi.dim)) as order_date,
    (array['SUP-001', 'SUP-002', 'SUP-003', 'SUP-004', 'SUP-005'])[1 + ((pi.i - 1) % 5)] as sup_code,
    case
      when pi.i > 15 then 'partial'
      when pi.i > 14 then 'not_received'
      when pi.i % 7 = 0 then 'over'
      when pi.i % 7 = 1 then 'short'
      when pi.i % 7 = 2 then 'partial'
      else 'complete'
    end as receive_status
  from po_index pi
)
insert into public.purchase_orders (
  po_no, supplier_id, order_date, expected_date, received_date,
  po_status, receive_status, payment_terms_days, currency,
  freight_cost_exvat, duty_cost_exvat, other_cost_exvat, note
)
select
  'PO-2026-' || lpad(ps.i::text, 4, '0'),
  s.id,
  ps.order_date,
  ps.order_date + (7 + public.seed_int('poe' || ps.i, 10)),
  case when ps.receive_status <> 'not_received'
       then ps.order_date + (5 + public.seed_int('por' || ps.i, 16)) end,
  case when ps.receive_status in ('complete', 'over', 'short') then 'closed' else 'ordered' end,
  ps.receive_status,
  -- Snapshotted from the supplier master at issue time.
  s.payment_terms_days,
  s.currency,
  (500 + public.seed_int('pof' || ps.i, 2500))::numeric,
  0,
  (public.seed_int('poo' || ps.i, 500))::numeric,
  case ps.receive_status
    when 'over'  then 'Supplier shipped above ordered quantity — confirm whether to keep and bill the excess or return it.'
    when 'short' then 'Short delivery accepted and PO closed — raise a claim or re-order the shortfall.'
    when 'partial' then 'Balance outstanding — chase the supplier for the remainder before the due date.'
  end
from po_shape ps
join public.suppliers s on s.code = ps.sup_code;

-- Every product the supplier carries goes on the PO. Quantity scales off
-- the product’s own reorder point, so fast lines are bought in larger
-- runs than slow ones without a separate table of rules.
insert into public.purchase_order_lines (
  purchase_order_id, line_no, product_id, quantity_ordered, quantity_received, unit_cost_exvat
)
select
  po.id,
  row_number() over (partition by po.id order by p.sku),
  p.id,
  q.ordered,
  case po.receive_status
    when 'not_received' then 0
    when 'partial'      then floor(q.ordered * 0.6)
    when 'short'        then floor(q.ordered * 0.9)
    when 'over'         then q.ordered + ceil(q.ordered * 0.05) + 1
    else q.ordered
  end,
  round(p.standard_cost_exvat * (0.95 + public.seed_frac('puc' || po.po_no || p.sku) * 0.13), 2)
from public.purchase_orders po
join public.products p on p.supplier_id = po.supplier_id
cross join lateral (
  select greatest(3, round(p.reorder_point * (0.5 + public.seed_frac('pqt' || po.po_no || p.sku) * 0.6)))::numeric as ordered
) q;

-- ---------------------------------------------------------------------
-- Expenses
--
-- Cost of goods sold is taken from the sales that actually happened
-- rather than invented, so gross margin on the P&L is the real margin on
-- the seeded orders. Every other cost centre is drawn around its own
-- budget line, which gives budget-vs-actual a believable spread instead
-- of a perfect match.
-- ---------------------------------------------------------------------

insert into public.expenses (doc_no, expense_date, cost_center_id, description, amount_exvat, vat_amount)
select
  'EX-COGS-2026-' || lpad(t.m::text, 2, '0'),
  (make_date(2026, t.m, 1) + interval '1 month - 1 day')::date,
  cc.id,
  'Cost of goods sold — ' || to_char(make_date(2026, t.m, 1), 'Mon YYYY'),
  t.cogs,
  0
from (
  select extract(month from so.order_date)::int as m,
         round(sum(sol.quantity * sol.unit_cost_exvat), 2) as cogs
  from public.sales_orders so
  join public.sales_order_lines sol on sol.sales_order_id = so.id
  where so.status not in ('cancelled', 'returned')
  group by 1
) t
cross join (select id from public.cost_centers where code = 'CC-E-COGS') cc;

insert into public.expenses
  (doc_no, expense_date, cost_center_id, supplier_id, description, amount_exvat, vat_amount, status)
select
  'EX-2026-' || lpad(row_number() over (order by b.m, b.sort_order, b.k)::text, 4, '0'),
  make_date(2026, b.m, 1 + public.seed_int('exd' || b.code || b.m || b.k, 27)),
  b.cc_id,
  null,
  d.text || ' — ' || to_char(make_date(2026, b.m, 1), 'Mon YYYY'),
  b.amount,
  -- Salaries and wages carry no input VAT; everything else does.
  round(b.amount * case when b.code = 'CC-E-PERS' then 0 else 0.07 end, 2),
  'posted'
from (
  select
    cc.id as cc_id, cc.code, cc.sort_order, mm.month as m, kk.k,
    round(pl.amount * (0.82 + public.seed_frac('exa' || cc.code || mm.month || kk.k) * 0.36), 2) as amount
  from public.cost_centers cc
  cross join generate_series(1, 7) as mm(month)
  cross join generate_series(1, 1) as kk(k)
  join public.plan_lines pl
    on pl.cost_center_id = cc.id and pl.scenario = 'budget' and pl.year = 2026 and pl.month = mm.month
  where cc.kind = 'expense' and cc.code <> 'CC-E-COGS'
) b
cross join lateral (
  select case b.code
    when 'CC-E-PERS' then (array['Payroll and wages', 'Staff overtime and allowances', 'Social security contribution'])[b.k]
    when 'CC-E-RENT' then (array['Shop rent', 'Electricity and water', 'Internet and telephone'])[b.k]
    when 'CC-E-MKT'  then (array['Marketplace advertising', 'Meta and LINE ads', 'Influencer and content'])[b.k]
    when 'CC-E-LOG'  then (array['Courier charges', 'Packaging materials', 'Warehouse handling'])[b.k]
    else (array['Accounting and audit fees', 'Software subscriptions', 'Office supplies and sundries'])[b.k]
  end as text
) d;

-- ---------------------------------------------------------------------
-- AR — one receivable per order that was not cancelled.
--
-- Settlement timing follows the channel, because it genuinely differs:
-- a shop takes cash the same day, a marketplace pays out after 15 days,
-- and that gap is the whole reason a coffee retailer watches AR at all.
--
-- Today is treated as 4 August 2026 for ageing.
-- ---------------------------------------------------------------------

insert into public.ledger_entries
  (kind, doc_no, issue_date, due_date, counterparty, channel, sales_order_id, amount, paid_amount, status)
select
  'ar',
  'AR-' || substr(so.order_no, 4),
  so.order_date,
  so.order_date + terms.days,
  so.customer_name,
  so.channel,
  so.id,
  coalesce(so.grand_total_incvat, 0),
  pay.paid,
  pay.status
from public.sales_orders so
cross join lateral (
  select case
    when so.channel = 'Retail Store' then 0
    when so.channel in ('Shopee', 'Lazada', 'TikTok Shop') then 15
    else 7
  end as days
) terms
cross join lateral (
  select
    case
      when so.order_date + terms.days < date '2026-07-05' then coalesce(so.grand_total_incvat, 0)
      when public.seed_int('arp' || so.order_no, 100) < 45 then coalesce(so.grand_total_incvat, 0)
      when public.seed_int('arp' || so.order_no, 100) < 60 then round(coalesce(so.grand_total_incvat, 0) * 0.5, 2)
      else 0
    end as paid,
    case
      when so.order_date + terms.days < date '2026-07-05' then 'paid'
      when public.seed_int('arp' || so.order_no, 100) < 45 then 'paid'
      when public.seed_int('arp' || so.order_no, 100) < 60 then 'partial'
      when so.order_date + terms.days < date '2026-08-04' then 'overdue'
      else 'open'
    end as status
) pay
where so.status <> 'cancelled';

-- ---------------------------------------------------------------------
-- AP — one payable per issued PO, plus one per posted expense.
--
-- The PO payable uses the terms snapshotted on the document, not the
-- supplier’s current terms, which is the point of snapshotting them.
-- ---------------------------------------------------------------------

insert into public.ledger_entries
  (kind, doc_no, issue_date, due_date, counterparty, purchase_order_id, amount, paid_amount, status)
select
  'ap',
  'AP-' || substr(po.po_no, 4),
  po.order_date,
  po.order_date + po.payment_terms_days,
  s.name,
  po.id,
  v.total,
  case when po.order_date + po.payment_terms_days < date '2026-07-05' then v.total else 0 end,
  case
    when po.order_date + po.payment_terms_days < date '2026-07-05' then 'paid'
    when po.order_date + po.payment_terms_days < date '2026-08-04' then 'overdue'
    else 'open'
  end
from public.purchase_orders po
join public.suppliers s on s.id = po.supplier_id
cross join lateral (
  select round(
    coalesce((select sum(pol.quantity_ordered * pol.unit_cost_exvat)
              from public.purchase_order_lines pol
              where pol.purchase_order_id = po.id), 0)
    + po.freight_cost_exvat + po.duty_cost_exvat + po.other_cost_exvat, 2) as total
) v
where po.po_status <> 'draft';

insert into public.ledger_entries
  (kind, doc_no, issue_date, due_date, counterparty, expense_id, amount, paid_amount, status)
select
  'ap',
  'AP-' || e.doc_no,
  e.expense_date,
  e.expense_date + 30,
  cc.name_en,
  e.id,
  round(e.amount_exvat + e.vat_amount, 2),
  case when e.expense_date + 30 < date '2026-07-05' then round(e.amount_exvat + e.vat_amount, 2) else 0 end,
  case
    when e.expense_date + 30 < date '2026-07-05' then 'paid'
    when e.expense_date + 30 < date '2026-08-04' then 'overdue'
    else 'open'
  end
from public.expenses e
join public.cost_centers cc on cc.id = e.cost_center_id
where e.status = 'posted';

-- ---------------------------------------------------------------------
-- Inventory ledger
--
-- Three sources, appended in the order they happen: an opening balance,
-- goods actually received on purchase orders, and goods sold. Stock on
-- hand is the running sum — never a stored column, so it cannot drift
-- away from the movements that explain it.
-- ---------------------------------------------------------------------

insert into public.inventory_movements
  (product_id, moved_at, movement_type, quantity_delta, unit_cost_exvat, reference, note)
select
  p.id, date '2026-01-01', 'opening',
  greatest(5, round(p.reorder_point * (1.2 + public.seed_frac('inv' || p.sku) * 1.4)))::numeric,
  p.standard_cost_exvat,
  'OPENING-2026',
  -- Deliberately avoids the word "into": if a quoting fault upstream ever
  -- leaves this literal unterminated, bare tokens reading `into FY2026`
  -- parse as SELECT ... INTO and Postgres reports a missing table, which
  -- sends you hunting for a relation that was never meant to exist.
  'Opening balance for FY2026'
from public.products p;

insert into public.inventory_movements
  (product_id, moved_at, movement_type, quantity_delta, unit_cost_exvat, reference)
select pol.product_id, po.received_date, 'purchase', pol.quantity_received, pol.unit_cost_exvat, po.po_no
from public.purchase_order_lines pol
join public.purchase_orders po on po.id = pol.purchase_order_id
where pol.quantity_received > 0 and po.received_date is not null;

-- Cancelled orders never left the shelf; returned orders came back, so
-- neither reduces stock.
insert into public.inventory_movements
  (product_id, moved_at, movement_type, quantity_delta, unit_cost_exvat, reference)
select sol.product_id, so.order_date, 'sale', -sol.quantity, sol.unit_cost_exvat, so.order_no
from public.sales_order_lines sol
join public.sales_orders so on so.id = sol.sales_order_id
where sol.product_id is not null
  and so.status not in ('cancelled', 'returned');

-- ---------------------------------------------------------------------
-- Seed scaffolding removed. These helpers exist only to generate the
-- rows above; leaving them behind would put two functions in the app’s
-- schema that nothing calls and someone would eventually wonder about.
-- ---------------------------------------------------------------------

drop function if exists public.seed_int(text, integer);
drop function if exists public.seed_frac(text);

-- ---------------------------------------------------------------------
-- Verification.
--
-- These are exact, not approximate — the data is a pure function of md5,
-- so the same numbers come out every time. Anything different means a
-- statement above did not do what it was supposed to.
--
-- Confirmed by executing all three files against Postgres 16:
--
--   sales orders            60
--   delivered               55
--   not delivered            5   (one each: pending/processing/shipped/
--                                 cancelled/returned)
--   order lines            100
--   purchase orders         16   (2 per month Jan–Jul, 2 open in Aug)
--   purchase order lines    33
--   expenses                42   (7 monthly COGS + 35 other)
--   AR entries              59   (every order except the 1 cancelled)
--   AP entries              58   (16 purchase orders + 42 expenses)
--   inventory movements    138
--
-- schema-02 should have reported 10 products, 55 customers, 40 members,
-- 108 budget lines and 54 forecast lines before this file ran.
-- ---------------------------------------------------------------------

select 'sales orders'        as item, count(*)::text as value from public.sales_orders
union all select 'delivered', count(*)::text from public.sales_orders where status = 'delivered'
union all select 'not delivered', count(*)::text from public.sales_orders where status <> 'delivered'
union all select 'order lines', count(*)::text from public.sales_order_lines
union all select 'orders with >1 line', count(*)::text from (
  select sales_order_id from public.sales_order_lines group by 1 having count(*) > 1) a
union all select 'revenue inc-VAT (delivered)', to_char(sum(grand_total_incvat), 'FM999,999,999.00')
  from public.sales_orders where status = 'delivered'
union all select 'purchase orders', count(*)::text from public.purchase_orders
union all select 'purchase order lines', count(*)::text from public.purchase_order_lines
union all select 'expenses', count(*)::text from public.expenses
union all select 'AR entries', count(*)::text from public.ledger_entries where kind = 'ar'
union all select 'AP entries', count(*)::text from public.ledger_entries where kind = 'ap'
union all select 'inventory movements', count(*)::text from public.inventory_movements;
