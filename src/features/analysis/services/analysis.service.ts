import "server-only";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { countsAsRevenue, getSalesOrders, type SalesOrderView } from "@/features/sales/services/sales.service";
import { daysBetween, monthStart, todayIso } from "@/domain/period";
import { worst, type DataReadiness } from "@/database/services/query";
import {
  contributionOf,
  customerKeyOf,
  mixBuilder,
  repeatOf,
  shiftIso,
  totalsOf,
  trendOf,
  type MixRow,
  type Totals,
  type TrendPoint,
} from "../types/analysis-math";

/**
 * The Analysis report: why the numbers moved, not what they are.
 *
 * The P&L states the result and the PSI report states the stock position.
 * Neither answers "which products, which channel, which customers" — this
 * does, and it has to arrive at the same revenue as the P&L while doing it
 * or it becomes a second set of books.
 *
 * This file is the I/O half: read, slice by date, label, rank. The
 * arithmetic lives in ../types/analysis-math.ts, which has no database in
 * it and can be run on its own.
 */

export interface AnalysisFilter {
  from?: string;
  to?: string;
}

export interface AnalysisReport {
  period: { from: string; to: string; days: number };
  /** The equal-length window immediately before, for every delta. */
  previous: { from: string; to: string };
  current: Totals;
  prior: Totals;
  granularity: "day" | "month";
  trend: TrendPoint[];
  channels: MixRow[];
  categories: MixRow[];
  /** Best sellers by gross profit — what actually pays the bills. */
  products: MixRow[];
  /** Sold at or below cost, worst first. Empty is the good outcome. */
  lossMakers: MixRow[];
  /** Sold with no cost recorded, so their margin is unknown, not 100%. */
  costMissing: MixRow[];
  customers: MixRow[];
  /** Buyers in this period who had never bought before it. */
  newCustomers: number;
  returningCustomers: number;
  /** Returning as a share of buyers, 0-1. Undefined when nobody bought. */
  repeatRate: number | undefined;
  /** Orders excluded from every figure above, and why they were. */
  excluded: { cancelled: number; returned: number };
  readiness: DataReadiness;
  message: string | null;
}

const CHANNEL_LABEL: Record<string, { en: string; th: string }> = {
  pos: { en: "Point of sale", th: "หน้าร้าน" },
  online: { en: "Own online store", th: "ร้านค้าออนไลน์ของเรา" },
  marketplace: { en: "Marketplace", th: "มาร์เก็ตเพลส" },
  wholesale: { en: "Wholesale", th: "ขายส่ง" },
};

export async function getAnalysisReport(
  filter: AnalysisFilter = {},
  lang: "en" | "th" = "en"
): Promise<AnalysisReport> {
  const today = todayIso();

  // Month to date by default, matching the Dashboard. Somebody moving
  // between the two screens should not have to notice that they disagree
  // about what "now" means.
  const to = filter.to ?? today;
  const from = filter.from ?? monthStart(Number(to.slice(0, 4)), Number(to.slice(5, 7)));

  const days = Math.max(1, daysBetween(from, to) + 1);
  const previous = { from: shiftIso(from, -days), to: shiftIso(from, -1) };

  /**
   * One unfiltered read, sliced here.
   *
   * The service could be asked for each window separately, but this screen
   * needs three overlapping views of the same table -- the period, the
   * period before it, and every order ever placed, to tell a first-time
   * buyer from a returning one. Three round trips to answer one question
   * about one table is not a saving.
   */
  const [all, products] = await Promise.all([getSalesOrders({}), getProducts()]);

  const state = worst(
    { readiness: all.readiness, message: all.message },
    { readiness: products.readiness, message: products.message }
  );

  const counted = all.rows.filter(countsAsRevenue);
  const inWindow = (o: SalesOrderView, a: string, b: string) => o.order_date >= a && o.order_date <= b;

  const currentOrders = counted.filter((o) => inWindow(o, from, to));
  const priorOrders = counted.filter((o) => inWindow(o, previous.from, previous.to));

  const current = totalsOf(currentOrders);
  const prior = totalsOf(priorOrders);

  // Daily up to about two months, monthly beyond. Ninety daily bars on a
  // phone is a texture, not a chart.
  const granularity: "day" | "month" = days <= 62 ? "day" : "month";

  // --- Breakdowns -----------------------------------------------------
  // All measured on goods revenue, so the slices sum to the whole. Shipping
  // belongs to no product and is reported on its own.
  const denominator = current.goodsRevenueExVat;

  const byChannel = mixBuilder();
  const byCategory = mixBuilder();
  const byProduct = mixBuilder();
  const byCustomer = mixBuilder();

  const productById = new Map(products.rows.map((p) => [p.id, p]));
  const th = lang === "th";

  for (const order of currentOrders) {
    const c = contributionOf(order);
    const channelKey = order.channel || "unknown";
    const channelName =
      CHANNEL_LABEL[channelKey]?.[th ? "th" : "en"] ??
      (channelKey === "unknown" ? (th ? "ไม่ระบุ" : "Unspecified") : channelKey);

    byCustomer.add({
      key: customerKeyOf(order),
      label: order.customer_name?.trim() || (th ? "ลูกค้าทั่วไป" : "Walk-in"),
      sublabel: order.member_id ?? undefined,
      orderId: order.id,
      revenueExVat: c.goodsRevenueExVat,
      cogsExVat: c.cogsExVat,
      units: order.units,
    });

    for (const { line, revenueExVat, cogsExVat, units } of c.lines) {
      const product = line.product_id ? productById.get(line.product_id) : undefined;

      byChannel.add({
        key: channelKey,
        label: channelName,
        orderId: order.id,
        revenueExVat,
        cogsExVat,
        units,
      });

      // A line whose product has been deleted, or that arrived from a
      // marketplace with no catalogue match, still sold. It is filed under
      // its own heading rather than dropped, because a breakdown that
      // quietly omits revenue is worse than one with an ugly row in it.
      byCategory.add({
        key: product?.category_code || "—",
        label: product
          ? (th ? product.category_name_th : product.category_name_en) || product.category_code
          : th
            ? "ไม่พบในแคตตาล็อก"
            : "Not in catalogue",
        orderId: order.id,
        revenueExVat,
        cogsExVat,
        units,
      });

      byProduct.add({
        key: line.product_id ?? `sku:${line.sku}`,
        label: line.product_name || line.sku,
        sublabel: line.sku,
        orderId: order.id,
        revenueExVat,
        cogsExVat,
        units,
      });
    }
  }

  const allProducts = byProduct.finish(denominator);

  /**
   * A product with no cost recorded is not a product with a 100% margin.
   *
   * `unit_cost_exvat` is snapshotted onto the line at the time of sale. If
   * it is zero the margin cannot be computed, and leaving those rows in the
   * ranking would put them at the top of it -- the most profitable products
   * in the business would be the ones nobody has costed. They are pulled
   * out into their own list, which doubles as the fix-this queue.
   */
  const costMissing = allProducts.filter((p) => p.cogsExVat === 0 && p.revenueExVat > 0);
  const costed = allProducts.filter((p) => p.cogsExVat > 0);

  return {
    period: { from, to, days },
    previous,
    current,
    prior,
    granularity,
    trend: trendOf(currentOrders, from, to, granularity, lang),
    channels: byChannel.finish(denominator),
    categories: byCategory.finish(denominator),
    products: [...costed].sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 10),
    lossMakers: costed.filter((p) => p.grossProfit <= 0).sort((a, b) => a.grossProfit - b.grossProfit),
    costMissing,
    customers: byCustomer.finish(denominator).slice(0, 10),
    ...repeatOf(counted, currentOrders, from),
    excluded: {
      cancelled: all.rows.filter((o) => o.status === "cancelled" && inWindow(o, from, to)).length,
      returned: all.rows.filter((o) => o.status === "returned" && inWindow(o, from, to)).length,
    },
    readiness: state.readiness,
    message: state.message,
  };
}
