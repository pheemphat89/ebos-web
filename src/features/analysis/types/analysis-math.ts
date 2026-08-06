/**
 * The arithmetic behind the Analysis screen. Pure functions, no I/O — the
 * same split as pnl/types/pnl-statement.ts, and for the same reason: the
 * part that can be quietly wrong is the part that should be runnable on its
 * own, without a database in the way.
 *
 * THE BASIS, WHICH IS THE P&L'S BASIS:
 *
 *   * Revenue is EX-VAT. Sales are stored inc-VAT because that is what the
 *     customer paid; cost is stored ex-VAT because that is what the supplier
 *     invoiced. Comparing the two as stored overstates gross margin by about
 *     seven points, every time, and both numbers look plausible alone.
 *   * Order-level discounts are deducted, because they were never charged.
 *     A 100 baht coupon is revenue that did not arrive, not marketing spend.
 *   * Shipping charged to the customer is revenue, and the cost of
 *     delivering is an expense on the warehouse line, not a cost of goods.
 *
 * See src/features/pnl/services/pnl.service.ts, which reasons this through
 * at length. If that file's basis changes, this one has to move with it.
 */

import { monthStart } from "@/domain/period";
import { exVat, toSatang } from "@/domain/vat";

/** The order fields this module needs. Structural, so `SalesOrderView` fits. */
export interface AnalysableOrder {
  id: string;
  order_date: string;
  channel: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  member_id: string | null;
  shipping_charge_incvat: number;
  coupon_discount_incvat: number;
  platform_discount_incvat: number;
  member_discount_incvat: number;
  point_discount_incvat: number;
  units: number;
  lines: AnalysableLine[];
}

export interface AnalysableLine {
  product_id: string | null;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price_incvat: number;
  line_total_incvat: number;
  unit_cost_exvat: number;
}

export interface Discounts {
  coupon: number;
  platform: number;
  member: number;
  point: number;
  total: number;
  /** Discount as a share of gross goods value, before it was taken off. */
  shareOfGross: number | undefined;
}

/** Every headline figure for one window of time. */
export interface Totals {
  /** Goods after order-level discounts, plus shipping. Ties to the P&L. */
  revenueExVat: number;
  /**
   * Goods only, after discounts. Margin is measured against this rather
   * than against total revenue: shipping income carries no cost of goods,
   * so folding it in lifts the margin percentage without anybody having
   * sold anything better.
   */
  goodsRevenueExVat: number;
  shippingExVat: number;
  cogsExVat: number;
  grossProfit: number;
  /** Ratio, not a pre-multiplied percentage. Undefined when no revenue. */
  grossMargin: number | undefined;
  orders: number;
  units: number;
  /** Average order value, ex-VAT. Undefined when no orders. */
  aov: number | undefined;
  /** Distinct buyers, keyed as `customerKeyOf` describes. */
  customers: number;
  /** What was given away, inc-VAT, split by who granted it. */
  discounts: Discounts;
}

export interface TrendPoint {
  key: string;
  label: string;
  revenueExVat: number;
  grossProfit: number;
  orders: number;
  /** False for a bucket the period only partly covers — see `trendOf`. */
  complete: boolean;
}

/** One slice of the business: a channel, a category, a product, a customer. */
export interface MixRow {
  key: string;
  label: string;
  sublabel?: string;
  revenueExVat: number;
  cogsExVat: number;
  grossProfit: number;
  grossMargin: number | undefined;
  units: number;
  orders: number;
  /** Share of the period's goods revenue, 0-1. */
  share: number;
}

/** ISO date shifted by whole days. Built in UTC, for the reason period.ts gives. */
export function shiftIso(iso: string, days: number): string {
  const at = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  return new Date(at + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Where a buyer's identity comes from, in order of how much it can be
 * trusted.
 *
 * Marketplace orders arrive without a customer record and often without a
 * member id, so keying on `customer_id` alone would file every one of them
 * under "unknown" and report a repeat rate of zero for half the business.
 * Falling through to phone and then to a normalised name recovers most of
 * them; an order carrying none of the four is genuinely anonymous and is
 * counted as its own one-off buyer rather than merged with every other
 * blank.
 */
/**
 * The fields customerKeyOf actually reads, factored out so a caller with
 * just these five — a customer-registry row has no order to build a full
 * AnalysableOrder from — can key it identically without an unsafe cast.
 * AnalysableOrder has strictly more fields than this, so every existing
 * caller keeps typechecking unchanged.
 */
export interface CustomerIdentity {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  member_id: string | null;
}

export function customerKeyOf(order: CustomerIdentity): string {
  if (order.customer_id) return `id:${order.customer_id}`;
  if (order.member_id) return `member:${order.member_id.trim().toUpperCase()}`;
  if (order.customer_phone) {
    const digits = order.customer_phone.replace(/\D/g, "");
    if (digits) return `phone:${digits}`;
  }
  const name = order.customer_name?.trim().toLowerCase();
  if (name) return `name:${name}`;
  return `order:${order.id}`;
}

/**
 * What one order contributed, and what each of its lines did.
 *
 * ORDER-LEVEL DISCOUNTS ARE SPREAD ACROSS THE LINES, pro rata by line
 * value. Without that the parts do not sum to the whole: a 500 baht coupon
 * would sit on the order while the product breakdown still showed full
 * price, and the two views of the same period would disagree by exactly the
 * discounts — which reads as a rounding fault and is not one.
 *
 * Shipping is not spread, because it is not attributable to a product. It
 * stays at order level and is reported separately.
 */
export function contributionOf(order: AnalysableOrder) {
  const goodsGrossIncVat = order.lines.reduce((sum, line) => sum + line.line_total_incvat, 0);

  const discounts = {
    coupon: order.coupon_discount_incvat,
    platform: order.platform_discount_incvat,
    member: order.member_discount_incvat,
    point: order.point_discount_incvat,
  };
  const discountTotal = discounts.coupon + discounts.platform + discounts.member + discounts.point;

  const lines = order.lines.map((line) => {
    // A zero-value order cannot have a discount apportioned by value. It
    // can exist -- an all-premium giveaway order -- so guard rather than
    // divide and send NaN through every total downstream.
    const share = goodsGrossIncVat > 0 ? line.line_total_incvat / goodsGrossIncVat : 0;
    const netIncVat = line.line_total_incvat - discountTotal * share;
    return {
      line,
      revenueExVat: exVat(netIncVat),
      cogsExVat: line.quantity * line.unit_cost_exvat,
      // Premium giveaways are excluded from units, as the sales screen does:
      // counting a free tote as a unit sold destroys average selling price.
      units: line.unit_price_incvat > 0 ? line.quantity : 0,
    };
  });

  const goodsRevenueExVat = lines.reduce((sum, l) => sum + l.revenueExVat, 0);
  const shippingExVat = exVat(order.shipping_charge_incvat);

  return {
    lines,
    goodsGrossIncVat,
    discounts,
    discountTotal,
    goodsRevenueExVat,
    shippingExVat,
    revenueExVat: goodsRevenueExVat + shippingExVat,
    cogsExVat: lines.reduce((sum, l) => sum + l.cogsExVat, 0),
  };
}

export function totalsOf(orders: readonly AnalysableOrder[]): Totals {
  let goodsRevenueExVat = 0;
  let shippingExVat = 0;
  let cogsExVat = 0;
  let units = 0;
  let goodsGrossIncVat = 0;
  const discounts = { coupon: 0, platform: 0, member: 0, point: 0 };
  const buyers = new Set<string>();

  for (const order of orders) {
    const c = contributionOf(order);
    goodsRevenueExVat += c.goodsRevenueExVat;
    shippingExVat += c.shippingExVat;
    cogsExVat += c.cogsExVat;
    goodsGrossIncVat += c.goodsGrossIncVat;
    units += order.units;
    discounts.coupon += c.discounts.coupon;
    discounts.platform += c.discounts.platform;
    discounts.member += c.discounts.member;
    discounts.point += c.discounts.point;
    buyers.add(customerKeyOf(order));
  }

  const revenueExVat = goodsRevenueExVat + shippingExVat;
  const grossProfit = goodsRevenueExVat - cogsExVat;
  const discountTotal = discounts.coupon + discounts.platform + discounts.member + discounts.point;

  return {
    revenueExVat: toSatang(revenueExVat),
    goodsRevenueExVat: toSatang(goodsRevenueExVat),
    shippingExVat: toSatang(shippingExVat),
    cogsExVat: toSatang(cogsExVat),
    grossProfit: toSatang(grossProfit),
    grossMargin: goodsRevenueExVat > 0 ? grossProfit / goodsRevenueExVat : undefined,
    orders: orders.length,
    units,
    aov: orders.length > 0 ? toSatang(revenueExVat / orders.length) : undefined,
    customers: buyers.size,
    discounts: {
      ...discounts,
      total: toSatang(discountTotal),
      shareOfGross: goodsGrossIncVat > 0 ? discountTotal / goodsGrossIncVat : undefined,
    },
  };
}

/**
 * The trend, bucketed so the chart has a readable number of bars.
 *
 * EVERY BUCKET IN THE RANGE IS EMITTED, including the empty ones. A chart
 * built only from days that have sales silently closes the gaps and turns a
 * fortnight of nothing into a smooth line.
 *
 * The first and last buckets of a monthly trend are usually partial -- a
 * period ending on the 6th contributes six days to that month -- so they
 * are flagged. A part-month plotted next to whole ones is the most
 * convincing wrong number a chart can produce.
 */
export function trendOf(
  orders: readonly AnalysableOrder[],
  from: string,
  to: string,
  granularity: "day" | "month",
  lang: "en" | "th"
): TrendPoint[] {
  const buckets = new Map<string, TrendPoint>();

  const monthLabel = new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
  const dayLabel = new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

  const keyOf = (iso: string) => (granularity === "day" ? iso : iso.slice(0, 7));
  const labelOf = (key: string) => {
    const iso = granularity === "day" ? key : `${key}-01`;
    const at = new Date(`${iso}T00:00:00Z`);
    return granularity === "day" ? dayLabel.format(at) : monthLabel.format(at);
  };

  if (granularity === "day") {
    for (let d = from; d <= to; d = shiftIso(d, 1)) {
      buckets.set(d, { key: d, label: labelOf(d), revenueExVat: 0, grossProfit: 0, orders: 0, complete: true });
    }
  } else {
    let cursor = `${from.slice(0, 7)}-01`;
    while (cursor.slice(0, 7) <= to.slice(0, 7)) {
      const key = cursor.slice(0, 7);
      const year = Number(key.slice(0, 4));
      const month = Number(key.slice(5, 7));
      const lastDay = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      // Whole only when the period covers the 1st through the last day.
      const complete = from <= `${key}-01` && to >= lastDay;
      buckets.set(key, { key, label: labelOf(key), revenueExVat: 0, grossProfit: 0, orders: 0, complete });
      cursor = month === 12 ? `${year + 1}-01-01` : monthStart(year, month + 1);
    }
  }

  for (const order of orders) {
    const bucket = buckets.get(keyOf(order.order_date));
    if (!bucket) continue;
    const c = contributionOf(order);
    bucket.revenueExVat += c.revenueExVat;
    bucket.grossProfit += c.goodsRevenueExVat - c.cogsExVat;
    bucket.orders += 1;
  }

  return [...buckets.values()].map((b) => ({
    ...b,
    revenueExVat: toSatang(b.revenueExVat),
    grossProfit: toSatang(b.grossProfit),
  }));
}

/**
 * Accumulator shared by every breakdown, so they all compute margin alike.
 *
 * Four near-identical reducers would drift apart one edit at a time, and
 * the first thing to go would be the denominator behind `share`.
 */
export function mixBuilder() {
  const rows = new Map<string, MixRow & { orderIds: Set<string> }>();

  const add = (input: {
    key: string;
    label: string;
    sublabel?: string;
    orderId: string;
    revenueExVat: number;
    cogsExVat: number;
    units: number;
  }) => {
    const row = rows.get(input.key) ?? {
      key: input.key,
      label: input.label,
      sublabel: input.sublabel,
      revenueExVat: 0,
      cogsExVat: 0,
      grossProfit: 0,
      grossMargin: undefined,
      units: 0,
      orders: 0,
      share: 0,
      orderIds: new Set<string>(),
    };
    row.revenueExVat += input.revenueExVat;
    row.cogsExVat += input.cogsExVat;
    row.units += input.units;
    row.orderIds.add(input.orderId);
    rows.set(input.key, row);
  };

  const finish = (denominator: number): MixRow[] =>
    [...rows.values()]
      .map(({ orderIds, ...row }) => {
        const grossProfit = row.revenueExVat - row.cogsExVat;
        return {
          ...row,
          revenueExVat: toSatang(row.revenueExVat),
          cogsExVat: toSatang(row.cogsExVat),
          grossProfit: toSatang(grossProfit),
          grossMargin: row.revenueExVat > 0 ? grossProfit / row.revenueExVat : undefined,
          orders: orderIds.size,
          share: denominator > 0 ? row.revenueExVat / denominator : 0,
        };
      })
      .sort((a, b) => b.revenueExVat - a.revenueExVat);

  return { add, finish };
}

/**
 * New buyers versus returning ones.
 *
 * "New" is measured against the whole history, not against the window: a
 * customer who last bought in March is returning in August, even though
 * August is the only month on screen. Deciding it from the window alone
 * would report a business made entirely of new customers every time
 * somebody narrowed the date range, which is the opposite of the truth.
 */
export function repeatOf(
  allCounted: readonly AnalysableOrder[],
  currentOrders: readonly AnalysableOrder[],
  from: string
): { newCustomers: number; returningCustomers: number; repeatRate: number | undefined } {
  const firstSeen = new Map<string, string>();
  for (const order of allCounted) {
    const key = customerKeyOf(order);
    const seen = firstSeen.get(key);
    if (!seen || order.order_date < seen) firstSeen.set(key, order.order_date);
  }

  const buyers = new Set(currentOrders.map(customerKeyOf));
  let fresh = 0;
  for (const key of buyers) if ((firstSeen.get(key) ?? from) >= from) fresh += 1;

  const returning = buyers.size - fresh;
  return {
    newCustomers: fresh,
    returningCustomers: returning,
    repeatRate: buyers.size > 0 ? returning / buyers.size : undefined,
  };
}

/**
 * Movement between two periods, as a ratio.
 *
 * Undefined when the prior period is zero: a rise from nothing is not an
 * infinite improvement, it is a comparison that cannot be made, and
 * StatCard renders no delta at all rather than a misleading one.
 */
export function deltaOf(current: number, prior: number): number | undefined {
  if (!Number.isFinite(current) || !Number.isFinite(prior) || prior === 0) return undefined;
  return (current - prior) / Math.abs(prior);
}
