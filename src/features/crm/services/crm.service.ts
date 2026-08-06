import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { countsAsRevenue, getSalesOrders } from "@/features/sales/services/sales.service";
import { rhythmOf, type CustomerStatus } from "@/features/analysis/types/analysis-behaviour";
import { contributionOf, customerKeyOf, mixBuilder, type MixRow } from "@/features/analysis/types/analysis-math";
import { todayIso } from "@/domain/period";
import { toSatang } from "@/domain/vat";
import type { CustomerRow } from "@/database/types/database.types";

/**
 * The customer directory: everybody who has ever bought something, plus
 * everybody registered through "+ Add customer" who has not bought yet —
 * identified and totalled the same way the Analysis screen does.
 *
 * BUILT FROM SALES ORDERS FIRST, THE `customers` TABLE SECOND. The table
 * only gains a row when an order carries a Member ID (see
 * sales.actions.ts) or somebody is added by hand here — a walk-in sale is
 * recorded on the order and nowhere else. A directory sourced from
 * `customers` alone would silently drop every customer who has never been
 * asked for a member ID, which on this dataset is most of them. The table
 * is still consulted, for the fields an order does not carry (tax ID, a
 * saved address) and for people who exist but have not ordered yet.
 *
 * IDENTITY, TOTALS AND STATUS ALL COME FROM THE SAME PLACE AS ANALYSIS:
 * `customerKeyOf` and `contributionOf` from analysis/types/analysis-math,
 * and `rhythmOf` from analysis/types/analysis-behaviour. A customer page
 * that quietly used a different rule for "is this the same person" or
 * "have they gone quiet" would disagree with the Analysis screen about
 * the same customer, and there would be no way to tell which one was
 * wrong.
 */

/** "no_orders" sits outside rhythmOf's three states because it is not a
 * judgement about rhythm at all — there is no rhythm yet to judge. */
export type CustomerLifecycle = CustomerStatus | "no_orders";

export interface CustomerSummary {
  /** See customerKeyOf: id, then member ID, then phone, then name. */
  key: string;
  name: string;
  phone: string | null;
  memberId: string | null;
  taxId: string | null;
  /** Subdistrict, district, province, postcode — joined, or null with none saved. */
  addressLine: string | null;
  orders: number;
  units: number;
  /** Goods only, ex-VAT, lifetime. Same basis as Analysis. */
  revenueExVat: number;
  grossProfit: number;
  /** Null for a registered customer who has never had a counted order. */
  firstOrder: string | null;
  lastOrder: string | null;
  typicalGapDays: number | null;
  daysSinceLastOrder: number | null;
  status: CustomerLifecycle;
}

export interface CustomerDirectory {
  rows: CustomerSummary[];
  readiness: DataReadiness;
  message: string | null;
}

function addressLineOf(row: CustomerRow | undefined): string | null {
  if (!row) return null;
  const parts = [row.subdistrict, row.district, row.province, row.postcode].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

interface Agg {
  key: string;
  name: string;
  phone: string | null;
  memberId: string | null;
  orders: number;
  units: number;
  revenueExVat: number;
  grossProfit: number;
  dates: string[];
}

export async function getCustomerDirectory(): Promise<CustomerDirectory> {
  const [sales, customers] = await Promise.all([getSalesOrders({}), fetchAll<CustomerRow>("customers")]);

  const state = worst(
    { readiness: sales.readiness, message: sales.message },
    { readiness: customers.readiness, message: customers.message }
  );

  const byMemberId = new Map(customers.rows.filter((c) => c.member_id).map((c) => [c.member_id!, c]));
  const today = todayIso();

  const byCustomer = new Map<string, Agg>();

  for (const order of sales.rows.filter(countsAsRevenue)) {
    const key = customerKeyOf(order);
    const c = contributionOf(order);
    const agg = byCustomer.get(key) ?? {
      key,
      name: order.customer_name?.trim() || "—",
      phone: order.customer_phone,
      memberId: order.member_id,
      orders: 0,
      units: 0,
      revenueExVat: 0,
      grossProfit: 0,
      dates: [],
    };
    agg.orders += 1;
    agg.units += order.units;
    agg.revenueExVat += c.goodsRevenueExVat;
    agg.grossProfit += c.goodsRevenueExVat - c.cogsExVat;
    agg.dates.push(order.order_date);
    // A later order's Member ID wins: it is the more recent statement of
    // who this person is, and an early walk-in order should not keep a
    // customer permanently unlinked once they have joined.
    if (order.member_id) agg.memberId = order.member_id;
    byCustomer.set(key, agg);
  }

  // Registered customers with no counted order yet still belong in the
  // directory -- otherwise "+ Add customer" would create somebody nobody
  // could find until their first sale. Keyed the identical way an order
  // from them eventually would be, via the same customerKeyOf, so the row
  // created here and the order that later arrives resolve to one customer
  // rather than two.
  for (const record of customers.rows) {
    const key = customerKeyOf({
      id: record.id,
      customer_id: null,
      customer_name: record.name,
      customer_phone: record.phone,
      member_id: record.member_id,
    });
    if (byCustomer.has(key)) continue;
    byCustomer.set(key, {
      key,
      name: record.name,
      phone: record.phone,
      memberId: record.member_id,
      orders: 0,
      units: 0,
      revenueExVat: 0,
      grossProfit: 0,
      dates: [],
    });
  }

  const rows: CustomerSummary[] = [...byCustomer.values()]
    .map((agg): CustomerSummary => {
      const sorted = [...agg.dates].sort();
      const record = agg.memberId ? byMemberId.get(agg.memberId) : undefined;
      const rhythm = agg.dates.length > 0 ? rhythmOf(agg.dates, today) : null;
      return {
        key: agg.key,
        name: agg.name,
        phone: agg.phone,
        memberId: agg.memberId,
        taxId: record?.tax_id ?? null,
        addressLine: addressLineOf(record),
        orders: agg.orders,
        units: agg.units,
        revenueExVat: toSatang(agg.revenueExVat),
        grossProfit: toSatang(agg.grossProfit),
        firstOrder: sorted[0] ?? null,
        lastOrder: sorted[sorted.length - 1] ?? null,
        typicalGapDays: rhythm?.typicalGapDays ?? null,
        daysSinceLastOrder: rhythm?.daysSinceLastOrder ?? null,
        status: rhythm?.status ?? "no_orders",
      };
    })
    .sort((a, b) => b.revenueExVat - a.revenueExVat);

  return { rows, readiness: state.readiness, message: state.message };
}

export interface CustomerOrderRow {
  orderNo: string;
  date: string;
  channel: string;
  units: number;
  revenueExVat: number;
  status: string;
}

export interface CustomerProfile {
  summary: CustomerSummary;
  orders: CustomerOrderRow[];
  /** Lifetime product mix, shares measured against this customer's own revenue. */
  products: MixRow[];
  readiness: DataReadiness;
  message: string | null;
}

/**
 * One customer's full record, or null if the key matches nobody.
 *
 * Reads the order table a second time rather than threading order-level
 * detail through `getCustomerDirectory`: the directory answers "who and
 * how much", this answers "which orders and which products", and forcing
 * one function to carry both makes it slower for the page that only ever
 * needed the first. Two passes over a dataset this size is not a cost
 * worth avoiding at the price of that.
 */
export async function getCustomerProfile(key: string): Promise<CustomerProfile | null> {
  const directory = await getCustomerDirectory();
  const summary = directory.rows.find((r) => r.key === key);
  if (!summary) return null;

  const [sales, products] = await Promise.all([getSalesOrders({}), getProducts()]);
  const theirOrders = sales.rows.filter(countsAsRevenue).filter((o) => customerKeyOf(o) === key);

  const orders: CustomerOrderRow[] = theirOrders
    .map((o) => {
      const c = contributionOf(o);
      return {
        orderNo: o.order_no,
        date: o.order_date,
        channel: o.channel,
        units: o.units,
        revenueExVat: toSatang(c.goodsRevenueExVat),
        status: o.status,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const productById = new Map(products.rows.map((p) => [p.id, p]));
  const mix = mixBuilder();
  for (const order of theirOrders) {
    const c = contributionOf(order);
    for (const { line, revenueExVat, cogsExVat, units } of c.lines) {
      const product = line.product_id ? productById.get(line.product_id) : undefined;
      mix.add({
        key: line.product_id ?? `sku:${line.sku}`,
        label: product?.product_name ?? line.product_name ?? line.sku,
        sublabel: line.sku,
        orderId: order.id,
        revenueExVat,
        cogsExVat,
        units,
      });
    }
  }

  return {
    summary,
    orders,
    products: mix.finish(summary.revenueExVat),
    readiness: directory.readiness,
    message: directory.message,
  };
}
