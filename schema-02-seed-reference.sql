-- EBOS — Seed part 1: reference data, products, customers, budget, forecast.
-- Run after schema-01-core.sql. Then run schema-03-seed-transactions.sql.
--
-- DETERMINISM. Everything generated below is a pure function of md5(), not
-- random(). Re-running produces byte-identical data, which is what makes
-- the numbers on the dashboard reproducible and a bug in a report
-- something you can point at twice. random() with setseed() would drift
-- the moment anyone reordered a statement.
--
-- The business modelled is a Thai specialty coffee and tea retailer
-- selling through marketplaces, its own website, LINE, and three shops.

-- ---------------------------------------------------------------------
-- Clear what this file seeds, so it can be re-run.
--
-- DESTRUCTIVE — read before running. This empties the master and
-- reference tables. `cascade` also empties the transaction tables that
-- reference them (sales orders, purchase orders, expenses, the ledger and
-- the inventory movements), which schema-03 then repopulates.
--
-- It is here because without it a second run dies on
-- `duplicate key value violates unique constraint "uq_customers_member"`,
-- and a seed file you cannot retry is a seed file that strands you the
-- first time anything else goes wrong.
--
-- If you have entered real business data, do NOT run this file.
-- ---------------------------------------------------------------------

truncate table
  public.categories,
  public.divisions,
  public.units,
  public.branches,
  public.suppliers,
  public.cost_centers,
  public.products,
  public.customers,
  public.plan_lines,
  public.app_settings
cascade;

-- ---------------------------------------------------------------------
-- Seed helpers. Dropped again at the end of schema-03.
--
-- bit(28) rather than bit(32) on purpose: 2^28 fits in a signed int with
-- room to spare, so the result is always non-negative and there is no
-- abs() to overflow on INT_MIN.
-- ---------------------------------------------------------------------

create or replace function public.seed_int(seed text, n integer)
returns integer language sql immutable as $$
  select (('x' || substr(md5(seed), 1, 7))::bit(28)::int) % n
$$;

create or replace function public.seed_frac(seed text)
returns numeric language sql immutable as $$
  select (('x' || substr(md5(seed), 1, 7))::bit(28)::int)::numeric / 268435456
$$;

-- ---------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------

insert into public.categories (code, name_en, name_th, sort_order) values
  ('COFFEE',  'Coffee',      'กาแฟ',        10),
  ('TEA',     'Tea',         'ชา',          20),
  ('SYRUP',   'Syrup',       'ไซรัป',        30),
  ('MERCH',   'Merchandise', 'ของใช้',       40),
  ('PREMIUM', 'Premium',     'ของแถม',       50)
on conflict (code) do nothing;

insert into public.divisions (code, name_en, name_th, sort_order) values
  ('BEV',    'Beverage',     'เครื่องดื่ม',      10),
  ('NONBEV', 'Non-Beverage', 'ไม่ใช่เครื่องดื่ม', 20)
on conflict (code) do nothing;

insert into public.units (code, name_en, name_th, sort_order) values
  ('PCS', 'Piece',  'ชิ้น',  10),
  ('BAG', 'Bag',    'ถุง',   20),
  ('BOX', 'Box',    'กล่อง', 30),
  ('BTL', 'Bottle', 'ขวด',   40),
  ('SET', 'Set',    'ชุด',   50)
on conflict (code) do nothing;

insert into public.branches (code, name_en, name_th, is_default) values
  ('HQ',    'Head Office',      'สำนักงานใหญ่',    true),
  ('BKK01', 'Bangkok - Silom',  'กรุงเทพฯ - สีลม', false),
  ('CNX01', 'Chiang Mai - Nimman', 'เชียงใหม่ - นิมมาน', false),
  ('PKT01', 'Phuket - Old Town', 'ภูเก็ต - เมืองเก่า', false)
on conflict (code) do nothing;

-- Payment terms differ per supplier on purpose: the PO screen shows this
-- read-only from the supplier master, so a spread here is what proves the
-- lookup is live rather than a hardcoded 30.
insert into public.suppliers
  (code, name, contact_name, phone, email, address, tax_id, payment_terms_days, register_date) values
  ('SUP-001', 'Doi Chang Coffee Estate Co., Ltd.', 'Kittipong S.', '053-701-201', 'sales@doichang-estate.co.th', '199 Moo 4, Wawee, Mae Suai, Chiang Rai 57180', '0575561000123', 30, '2024-02-12'),
  ('SUP-002', 'Chumphon Robusta Growers Co-op',     'Anucha P.',    '077-512-880', 'order@chumphonrobusta.co.th', '88/3 Tha Yang, Mueang Chumphon, Chumphon 86000', '0865548000456', 45, '2024-05-30'),
  ('SUP-003', 'Siam Tea House Trading Ltd.',        'Nattaporn W.', '02-215-4477', 'wholesale@siamteahouse.com', '412 Rama IV Rd, Bang Rak, Bangkok 10500', '0105557000789', 30, '2024-08-19'),
  ('SUP-004', 'Bangkok Beverage Ingredients Co.',   'Chaiwat R.',   '02-746-9010', 'sales@bkkbevingredients.co.th', '77 Bangna-Trad Rd, Bang Na, Bangkok 10260', '0105549000234', 60, '2025-01-15'),
  ('SUP-005', 'Nakorn Packaging & Merchandise',     'Pimjai T.',    '02-889-3355', 'contact@nakornpack.co.th', '5/22 Phutthamonthon Sai 4, Sam Phran, Nakhon Pathom 73220', '0735560000567', 30, '2025-03-04')
on conflict (code) do nothing;

insert into public.cost_centers (code, name_en, name_th, kind, sort_order) values
  ('CC-R-ONL',  'Online Sales',       'ขายออนไลน์',        'revenue', 10),
  ('CC-R-RTL',  'Retail Sales',       'ขายหน้าร้าน',        'revenue', 20),
  ('CC-R-WSL',  'Wholesale',          'ขายส่ง',            'revenue', 30),
  ('CC-E-COGS', 'Cost of Goods Sold', 'ต้นทุนขาย',          'expense', 40),
  ('CC-E-PERS', 'Personnel',          'ค่าใช้จ่ายพนักงาน',   'expense', 50),
  ('CC-E-RENT', 'Rent & Utilities',   'ค่าเช่าและสาธารณูปโภค', 'expense', 60),
  ('CC-E-MKT',  'Marketing',          'การตลาด',           'expense', 70),
  ('CC-E-LOG',  'Logistics',          'ค่าขนส่ง',           'expense', 80),
  ('CC-E-ADM',  'Admin & Other',      'บริหารและอื่นๆ',      'expense', 90)
on conflict (code) do nothing;

insert into public.app_settings (key, value, description) values
  ('vat_rate',                '0.07', 'Thai VAT rate used to derive ex-VAT revenue from inc-VAT sales.'),
  ('stock_fast_days',         '30',   'Days of cover at or below which a product counts as fast-moving.'),
  ('stock_normal_days',       '90',   'Days of cover at or below which a product counts as normal.'),
  ('stock_slow_days',         '180',  'Days of cover at or below which a product counts as slow-moving; beyond this it is non-moving.'),
  ('fiscal_year_start_month', '1',    'First month of the fiscal year.')
on conflict (key) do update set value = excluded.value, updated_at = now();

-- ---------------------------------------------------------------------
-- Products — the ten the whole seed revolves around.
--
-- Nine are sellable; PRM-TOT-01 is a giveaway with an RRP of zero and
-- is_premium set. It exists so the dashboard’s "units sold excludes
-- premium" rule has something to exclude — a rule with no data behind it
-- is untested code.
--
-- MFD/EXP are set only on consumables. A stainless tumbler has no expiry,
-- and inventing one would make FEFO reporting nonsense.
-- ---------------------------------------------------------------------

insert into public.products
  (sku, barcode, model_name, product_name, description,
   category_id, division_id, unit_id, supplier_id,
   inventory_model, rrp_price_incvat, standard_cost_exvat, reorder_point, mfd, exp, is_premium)
select
  v.sku, v.barcode, v.model_name, v.product_name, v.description,
  c.id, d.id, u.id, s.id,
  v.inventory_model, v.rrp, v.cost, v.reorder, v.mfd, v.exp, v.is_premium
from (values
  ('COF-ARB-250',  '8850001000012', 'Arabica Doi Chang',  'Arabica Whole Bean 250g',    'Single-origin washed arabica, medium roast, 250g valve bag.',      'COFFEE',  'BEV',    'BAG', 'SUP-001', 'FEFO',    420.00,  210.00, 8, date '2026-01-08', date '2027-01-08', false),
  ('COF-ARB-1KG',  '8850001000029', 'Arabica Doi Chang',  'Arabica Whole Bean 1kg',     'Single-origin washed arabica, medium roast, 1kg foodservice bag.', 'COFFEE',  'BEV',    'BAG', 'SUP-001', 'FEFO',   1490.00,  760.00,  3, date '2026-01-08', date '2027-01-08', false),
  ('COF-ROB-250',  '8850001000036', 'Robusta Chumphon',   'Robusta Ground 250g',        'Southern robusta, dark roast, ground for moka pot and dripper.',  'COFFEE',  'BEV',    'BAG', 'SUP-002', 'FEFO',    320.00,  150.00, 6, date '2026-01-15', date '2026-12-15', false),
  ('COF-DRP-10',   '8850001000043', 'Drip Series',        'Drip Bag Coffee 10 sachets', 'Ten single-serve drip sachets, arabica blend.',                    'COFFEE',  'BEV',    'BOX', 'SUP-001', 'FEFO',    350.00,  165.00,  6, date '2026-02-02', date '2027-02-02', false),
  ('TEA-JAS-100',  '8850002000019', 'Jasmine Green',      'Jasmine Green Tea 100g',     'Loose-leaf jasmine green tea, third-scenting grade, 100g tin.',    'TEA',     'BEV',    'BAG', 'SUP-003', 'FEFO',    280.00,  120.00,  5, date '2026-01-20', date '2027-07-20', false),
  ('TEA-OOL-100',  '8850002000026', 'Oolong No.12',       'Oolong Tea 100g',            'Doi Mae Salong oolong no.12, light oxidation, 100g tin.',          'TEA',     'BEV',    'BAG', 'SUP-003', 'FEFO',    390.00,  185.00,  4, date '2026-01-20', date '2027-07-20', false),
  ('SYR-VAN-750',  '8850003000016', 'Barista Syrup',      'Vanilla Syrup 750ml',        'Barista-grade vanilla syrup, 750ml pump bottle.',                  'SYRUP',   'BEV',    'BTL', 'SUP-004', 'FIFO',    260.00,  110.00,  5, date '2026-01-05', date '2027-07-05', false),
  ('SYR-CAR-750',  '8850003000023', 'Barista Syrup',      'Caramel Syrup 750ml',        'Barista-grade caramel syrup, 750ml pump bottle.',                  'SYRUP',   'BEV',    'BTL', 'SUP-004', 'FIFO',    260.00,  110.00,  5, date '2026-01-05', date '2027-07-05', false),
  ('MDS-TUM-350',  '8850004000013', 'Keep Cup',           'Stainless Tumbler 350ml',    'Double-wall stainless tumbler, 350ml, brand engraved.',            'MERCH',   'NONBEV', 'PCS', 'SUP-005', 'FIFO',    690.00,  295.00,  3, null,              null,              false),
  ('PRM-TOT-01',   '8850004000020', 'Canvas Tote',        'Canvas Tote Bag (Gift)',     'Cotton canvas tote given away on qualifying orders. Not for sale.', 'PREMIUM', 'NONBEV', 'PCS', 'SUP-005', 'FIFO',      0.00,   45.00, 12, null,              null,              true)
) as v(sku, barcode, model_name, product_name, description, cat, div, unit, sup, inventory_model, rrp, cost, reorder, mfd, exp, is_premium)
join public.categories c on c.code = v.cat
join public.divisions  d on d.code = v.div
join public.units      u on u.code = v.unit
join public.suppliers  s on s.code = v.sup
on conflict (sku) do nothing;

-- ---------------------------------------------------------------------
-- Customers — 55 rows.
--
-- 40 carry a member ID and 15 do not, because walk-in trade is real and
-- a customer table where every row is a member would make the repeat-rate
-- and RFM reports flatter than the business actually is.
--
-- Names and addresses are drawn from fixed pools by md5, so the same
-- customer number always produces the same person.
-- ---------------------------------------------------------------------

insert into public.customers
  (member_id, name, phone, email, tax_id, branch_id,
   addr_line1, addr_line2, subdistrict, district, province, postcode)
select
  case when i <= 40 then 'MEM-' || lpad(i::text, 4, '0') end,
  fn.name || ' ' || ln.name,
  '0' || (6 + public.seed_int('cph' || i, 4))::text || '-' ||
    lpad(public.seed_int('cp1' || i, 1000)::text, 3, '0') || '-' ||
    lpad(public.seed_int('cp2' || i, 10000)::text, 4, '0'),
  case when public.seed_int('cem' || i, 100) < 55
       then 'customer' || i || '@' || (array['gmail.com','hotmail.com','outlook.com','yahoo.co.th'])[1 + public.seed_int('cdm' || i, 4)]
  end,
  -- Only corporate buyers give a tax ID; most retail customers do not.
  case when public.seed_int('ctx' || i, 100) < 12
       then '0' || lpad(public.seed_int('ctv' || i, 1000000000)::text, 12, '0')
  end,
  b.id,
  (public.seed_int('cn1' || i, 300) + 1)::text || '/' ||
    (public.seed_int('cn2' || i, 60) + 1)::text || ' ' ||
    (array['หมู่บ้านสีวลี','คอนโดลุมพินี','หมู่บ้านพฤกษา','อาคารชุดไอดีโอ','หมู่บ้านมัณฑนา'])[1 + public.seed_int('cvl' || i, 5)] ||
    ' ชั้น ' || (1 + public.seed_int('cfl' || i, 20))::text,
  'ซอย' || (1 + public.seed_int('cso' || i, 40))::text || ' หมู่ ' ||
    (1 + public.seed_int('cmo' || i, 12))::text || ' ถนน' ||
    (array['สุขุมวิท','พหลโยธิน','รัชดาภิเษก','เพชรบุรีตัดใหม่','ลาดพร้าว','บางนา-ตราด'])[1 + public.seed_int('crd' || i, 6)],
  a.subdistrict, a.district, a.province, a.postcode
from generate_series(1, 55) as i
cross join lateral (
  select (array[
    'สมชาย','สมหญิง','ปรีชา','วิภาดา','ณัฐพล','ศิริพร','ธนกร','กมลวรรณ','อนุชา','พิมพ์ใจ',
    'วีระ','สุดารัตน์','ชัยวัฒน์','นภาพร','ธีรศักดิ์','อรทัย','ภาณุพงศ์','ปิยะนุช','กิตติศักดิ์','เบญจวรรณ'
  ])[1 + public.seed_int('cfn' || i, 20)] as name
) fn
cross join lateral (
  select (array[
    'ทองดี','ศรีสุข','พรมสุข','วงศ์ไทย','แสงจันทร์','บุญมี','รัตนโชติ','ใจดี',
    'อินทรีย์','สุวรรณ','เจริญสุข','พิทักษ์','มั่งมี','นิลกำแหง','ชัยมงคล'
  ])[1 + public.seed_int('cln' || i, 15)] as name
) ln
cross join lateral (
  -- Twelve real Thai subdistrict/district/province/postcode tuples. These
  -- match the cascade data in src/features/geography, so a seeded address
  -- is one the address picker could itself have produced.
  select * from (values
    ('คลองเตยเหนือ', 'วัฒนา',            'กรุงเทพมหานคร',  '10110'),
    ('ลาดยาว',       'จตุจักร',           'กรุงเทพมหานคร',  '10900'),
    ('สีลม',         'บางรัก',            'กรุงเทพมหานคร',  '10500'),
    ('สุเทพ',        'เมืองเชียงใหม่',     'เชียงใหม่',      '50200'),
    ('หนองควาย',     'หางดง',             'เชียงใหม่',      '50230'),
    ('ตลาดใหญ่',     'เมืองภูเก็ต',        'ภูเก็ต',         '83000'),
    ('ศรีราชา',      'ศรีราชา',           'ชลบุรี',         '20110'),
    ('ในเมือง',      'เมืองขอนแก่น',       'ขอนแก่น',        '40000'),
    ('หาดใหญ่',      'หาดใหญ่',           'สงขลา',          '90110'),
    ('บางตลาด',      'ปากเกร็ด',          'นนทบุรี',        '11120'),
    ('ในเมือง',      'เมืองนครราชสีมา',    'นครราชสีมา',     '30000'),
    ('เชิงเนิน',     'เมืองระยอง',         'ระยอง',          '21000')
  ) as t(subdistrict, district, province, postcode)
  offset public.seed_int('cad' || i, 12) limit 1
) a
join public.branches b
  on b.code = (array['HQ','BKK01','CNX01','PKT01'])[1 + public.seed_int('cbr' || i, 4)];

-- ---------------------------------------------------------------------
-- Budget — every month of 2026, every cost centre.
--
-- Revenue is budgeted at company level per month and split across the
-- three revenue centres; expenses are budgeted as a ratio of that month’s
-- revenue budget, which is how a small retailer actually plans. The
-- shape rises into Q4 because coffee retail in Thailand does.
-- ---------------------------------------------------------------------

insert into public.plan_lines (scenario, year, month, cost_center_id, amount)
select 'budget', 2026, m.month, cc.id, round(m.revenue * split.share, 2)
from (values
  (1, 8000), (2, 9000), (3, 11000), (4, 13000), (5, 15000), (6, 16000),
  (7, 17000), (8, 18000), (9, 19000), (10, 21000), (11, 24000), (12, 27000)
) as m(month, revenue)
join (values
  ('CC-R-ONL', 0.60), ('CC-R-RTL', 0.30), ('CC-R-WSL', 0.10),
  -- COGS is budgeted at 55%, not the 45% a textbook would suggest, because
  -- that is what the seeded product costs actually produce once the orders
  -- are generated. Budgeting a margin the catalogue cannot deliver would
  -- put the P&L permanently under budget for a reason no one could act on.
  ('CC-E-COGS', 0.55), ('CC-E-PERS', 0.10), ('CC-E-RENT', 0.04),
  ('CC-E-MKT', 0.07), ('CC-E-LOG', 0.035), ('CC-E-ADM', 0.025)
) as split(code, share) on true
join public.cost_centers cc on cc.code = split.code
on conflict (scenario, year, month, cost_center_id) do update set amount = excluded.amount;

-- ---------------------------------------------------------------------
-- Forecast — July to December 2026 only.
--
-- A forecast for a month that has already closed is not a forecast, it is
-- a rewrite of history, so January to June deliberately have none. The
-- dashboard’s revenue chart falls back actual -> forecast -> budget, and
-- that gap is exactly what the fallback is for.
--
-- The numbers run above budget because the seeded actuals do too: the
-- forecast is what someone would have re-planned in July after seeing
-- the first half land ahead.
-- ---------------------------------------------------------------------

insert into public.plan_lines (scenario, year, month, cost_center_id, amount)
select 'forecast', 2026, m.month, cc.id, round(m.revenue * split.share, 2)
from (values
  (7, 18000), (8, 19000), (9, 20000), (10, 22000), (11, 25000), (12, 28000)
) as m(month, revenue)
join (values
  ('CC-R-ONL', 0.62), ('CC-R-RTL', 0.28), ('CC-R-WSL', 0.10),
  ('CC-E-COGS', 0.54), ('CC-E-PERS', 0.095), ('CC-E-RENT', 0.038),
  ('CC-E-MKT', 0.072), ('CC-E-LOG', 0.033), ('CC-E-ADM', 0.022)
) as split(code, share) on true
join public.cost_centers cc on cc.code = split.code
on conflict (scenario, year, month, cost_center_id) do update set amount = excluded.amount;

-- Expect: 10 products, 55 customers, 40 members, 108 budget lines, 54 forecast lines.
select
  (select count(*) from public.products)  as products,
  (select count(*) from public.customers) as customers,
  (select count(*) from public.customers where member_id is not null) as members,
  (select count(*) from public.plan_lines where scenario = 'budget')   as budget_lines,
  (select count(*) from public.plan_lines where scenario = 'forecast') as forecast_lines;
