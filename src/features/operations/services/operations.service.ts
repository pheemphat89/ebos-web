import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { getPnlReport } from "@/features/pnl/services/pnl.service";
import { getLedgerBook, type LedgerBook } from "@/features/ledger/services/ledger.service";
import { toDate } from "@/features/pnl/types/pnl-statement";
import { monthStatesOf, todayIso, type MonthState } from "@/domain/period";
import { incomingAfter, onHandAsOf, trailingWeeklySale } from "@/domain/stock";
import { mondayOf } from "@/features/psi/types/psi-week";
import { exVat, toSatang } from "@/domain/vat";
import type {
  InventoryMovementRow,
  SalesOrderLineRow,
  SalesOrderRow,
} from "@/database/types/database.types";

/**
 * The three Operations overviews.
 *
 * All three read the same execution tables the entry screens write, and
 * two of them delegate outright — Finance to the P&L service and the
 * ledger, Sales to the same revenue definition the P&L uses. A separate
 * "overview" calculation is how a dashboard ends up quoting a number the
 * report it links to disagrees with.
 *
 * EVERY ACTUAL STOPS AT THE LAST CLOSED MONTH, except where a figure is
 * explicitly labelled as this month so far. See domain/period.ts.
 */

const EXCLUDED_STATUSES = new Set(["cancelled", "returned"]);

export interface MonthPoint {
  month: number;
  label: string;
  actual: number;
  budget: number;
  forecast: number;
  state: MonthState;
}

export interface ChannelShare {
  channel: string;
  revenueExVat: number;
  orders: number;
  share: number;
}

export interface ProductLine {
  sku: string;
  name: string;
  revenueExVat: number;
  units: number;
}

export interface SalesOverview {
  year: number;
  years: number[];
  monthStates: MonthState[];
  closedThrough: string;
  /** The last complete month, which is the one worth comparing. */
  lastClosedMonth: number | null;
  lastClosed: { revenueExVat: number; orders: number; units: number; aov: number };
  previousClosed: { revenueExVat: number; orders: number; units: number; aov: number };
  /** This month so far — always labelled as partial, never compared. */
  currentPartial: { revenueExVat: number; orders: number; units: number } | null;
  yearToDate: { revenueExVat: number; orders: number; units: number; aov: number };
  months: MonthPoint[];
  channels: ChannelShare[];
  topProducts: ProductLine[];
  readiness: DataReadiness;
  message: string | null;
}

export async function getSalesOverview(year: number): Promise<SalesOverview> {
  const [orders, lines, pnl] = await Promise.all([
    fetchAll<SalesOrderRow>("sales_orders"),
    fetchAll<SalesOrderLineRow>("sales_order_lines"),
    getPnlReport(year),
  ]);

  const state = worst(orders, lines, { readiness: pnl.readiness, message: pnl.message });
  const states = monthStatesOf(year);

  const linesByOrder = new Map<string, SalesOrderLineRow[]>();
  for (const line of lines.rows) {
    const bucket = linesByOrder.get(line.sales_order_id);
    if (bucket) bucket.push(line);
    else linesByOrder.set(line.sales_order_id, [line]);
  }

  /**
   * Revenue per order, ex-VAT, on exactly the definition the P&L uses:
   * lines plus shipping, less the order-level discounts. Anything else
   * here would put a different revenue figure on the Sales screen from the
   * one on the report it links to.
   */
  const revenueOf = (order: SalesOrderRow): number => {
    const goods = (linesByOrder.get(order.id) ?? []).reduce((sum, l) => sum + l.line_total_incvat, 0);
    return toSatang(
      exVat(
        goods +
          order.shipping_charge_incvat -
          order.coupon_discount_incvat -
          order.platform_discount_incvat -
          order.member_discount_incvat -
          order.point_discount_incvat
      )
    );
  };

  // Premium giveaways are excluded from units: counting a free tote as a
  // unit sold inflates volume and destroys average selling price.
  const unitsOf = (order: SalesOrderRow): number =>
    (linesByOrder.get(order.id) ?? []).reduce(
      (sum, l) => sum + (l.unit_price_incvat > 0 ? l.quantity : 0),
      0
    );

  const counted = orders.rows.filter(
    (order) => order.order_date.startsWith(`${year}-`) && !EXCLUDED_STATUSES.has(order.status)
  );

  const monthOf = (order: SalesOrderRow) => Number(order.order_date.slice(5, 7));

  const bucket = (predicate: (order: SalesOrderRow) => boolean) => {
    const matching = counted.filter(predicate);
    const revenueExVat = round2(matching.reduce((sum, o) => sum + revenueOf(o), 0));
    const units = matching.reduce((sum, o) => sum + unitsOf(o), 0);
    return {
      revenueExVat,
      orders: matching.length,
      units,
      aov: matching.length === 0 ? 0 : round2(revenueExVat / matching.length),
    };
  };

  const closedMonths = states
    .map((s, i) => (s === "closed" ? i + 1 : 0))
    .filter((m) => m > 0);
  const lastClosedMonth = closedMonths.length > 0 ? closedMonths[closedMonths.length - 1] : null;
  const previousMonth = closedMonths.length > 1 ? closedMonths[closedMonths.length - 2] : null;
  const currentMonth = states.indexOf("current") + 1;

  const revenueRow = pnl.statement.rows.find((row) => row.id === "revenue");

  const months: MonthPoint[] = states.map((monthState, index) => ({
    month: index + 1,
    label: `${year}-${String(index + 1).padStart(2, "0")}`,
    actual: revenueRow?.series.months[index].actual ?? 0,
    budget: revenueRow?.series.months[index].budget ?? 0,
    forecast: revenueRow?.series.months[index].forecast ?? 0,
    state: monthState,
  }));

  const byChannel = new Map<string, { revenueExVat: number; orders: number }>();
  for (const order of counted) {
    if (states[monthOf(order) - 1] !== "closed") continue;
    const entry = byChannel.get(order.channel) ?? { revenueExVat: 0, orders: 0 };
    entry.revenueExVat += revenueOf(order);
    entry.orders += 1;
    byChannel.set(order.channel, entry);
  }
  const channelTotal = [...byChannel.values()].reduce((sum, c) => sum + c.revenueExVat, 0);

  const byProduct = new Map<string, ProductLine>();
  for (const order of counted) {
    if (states[monthOf(order) - 1] !== "closed") continue;
    for (const line of linesByOrder.get(order.id) ?? []) {
      const entry = byProduct.get(line.sku) ?? {
        sku: line.sku,
        name: line.product_name,
        revenueExVat: 0,
        units: 0,
      };
      entry.revenueExVat += exVat(line.line_total_incvat);
      entry.units += line.unit_price_incvat > 0 ? line.quantity : 0;
      byProduct.set(line.sku, entry);
    }
  }

  return {
    year,
    years: pnl.years,
    monthStates: states,
    closedThrough: pnl.closedThrough,
    lastClosedMonth,
    lastClosed: bucket((o) => lastClosedMonth !== null && monthOf(o) === lastClosedMonth),
    previousClosed: bucket((o) => previousMonth !== null && monthOf(o) === previousMonth),
    currentPartial:
      currentMonth > 0
        ? (({ revenueExVat, orders, units }) => ({ revenueExVat, orders, units }))(
            bucket((o) => monthOf(o) === currentMonth)
          )
        : null,
    yearToDate: bucket((o) => states[monthOf(o) - 1] === "closed"),
    months,
    channels: [...byChannel.entries()]
      .map(([channel, value]) => ({
        channel,
        revenueExVat: round2(value.revenueExVat),
        orders: value.orders,
        share: channelTotal === 0 ? 0 : value.revenueExVat / channelTotal,
      }))
      .sort((a, b) => b.revenueExVat - a.revenueExVat),
    topProducts: [...byProduct.values()]
      .map((p) => ({ ...p, revenueExVat: round2(p.revenueExVat) }))
      .sort((a, b) => b.revenueExVat - a.revenueExVat)
      .slice(0, 8),
    readiness: state.readiness,
    message: state.message,
  };
}

export interface FinanceOverview {
  year: number;
  years: number[];
  closedThrough: string;
  yearToDate: { revenue: number; cogs: number; grossProfit: number; expenses: number; netProfit: number };
  fullYearEstimate: { revenue: number; netProfit: number };
  months: { label: string; revenue: number; cost: number; state: MonthState }[];
  ledger: LedgerBook;
  readiness: DataReadiness;
  message: string | null;
}

/**
 * Finance: the accrual result and the cash position, side by side and
 * clearly labelled as different things.
 *
 * There is NO cash-flow chart, deliberately. ledger_entries records how
 * much has been settled but not WHEN, so any cash curve drawn here would
 * be an invention — and an invented cash-flow line is the one chart on a
 * finance screen that can lose a company money. Ageing answers the same
 * question honestly with the data that exists.
 */
export async function getFinanceOverview(year: number): Promise<FinanceOverview> {
  const [pnl, ledger] = await Promise.all([getPnlReport(year), getLedgerBook()]);

  const state = worst(
    { readiness: pnl.readiness, message: pnl.message },
    { readiness: ledger.readiness, message: ledger.message }
  );

  const row = (id: string) => pnl.statement.rows.find((r) => r.id === id);
  const revenue = row("revenue");
  const cogs = row("cogs");
  const opex = row("operating_expense");
  const net = row("net_profit");

  const ytd = (id: string) => {
    const found = row(id);
    return found ? toDate(found.series, pnl.monthStates).actual : 0;
  };

  return {
    year,
    years: pnl.years,
    closedThrough: pnl.closedThrough,
    yearToDate: {
      revenue: ytd("revenue"),
      cogs: ytd("cogs"),
      grossProfit: ytd("gross_profit"),
      expenses: round2(ytd("cogs") + ytd("operating_expense")),
      netProfit: ytd("net_profit"),
    },
    fullYearEstimate: {
      revenue: revenue?.series.total.estimate ?? 0,
      netProfit: net?.series.total.estimate ?? 0,
    },
    months: pnl.monthStates.map((monthState, index) => ({
      label: `${year}-${String(index + 1).padStart(2, "0")}`,
      revenue: revenue?.series.months[index].actual ?? 0,
      cost: round2(
        (cogs?.series.months[index].actual ?? 0) + (opex?.series.months[index].actual ?? 0)
      ),
      state: monthState,
    })),
    ledger,
    readiness: state.readiness,
    message: state.message,
  };
}

export type StockLevel = "out" | "low" | "ok" | "over";

export interface StockLine {
  sku: string;
  name: string;
  categoryCode: string;
  unitCode: string;
  onHand: number;
  reorderPoint: number;
  costExVat: number;
  valueExVat: number;
  level: StockLevel;
  /** Units sold over the last 8 closed weeks, for the cover figure. */
  weeklySale: number;
  coverWeeks: number | null;
  /**
   * Movements already in the ledger but dated after today.
   *
   * Normally zero. A non-zero figure means a receipt was keyed with a
   * future date, and it is shown rather than dropped so the units do not
   * simply disappear from a screen that used to count them.
   */
  incoming: number;
  exp: string | null;
}

export interface InventoryOverview {
  lines: StockLine[];
  totals: { skus: number; valueExVat: number; out: number; low: number; over: number };
  today: string;
  readiness: DataReadiness;
  message: string | null;
}

/**
 * Stock on hand from the movement ledger, never from a stored quantity.
 *
 * A products.stock_on_hand column would be a second place for the truth
 * to live, and the two would diverge the first time a receipt was
 * corrected. Summing the ledger is slower and always right.
 */
export async function getInventoryOverview(): Promise<InventoryOverview> {
  const [movements, products] = await Promise.all([
    fetchAll<InventoryMovementRow>("inventory_movements"),
    getProducts(),
  ]);

  const state = worst(movements, { readiness: products.readiness, message: products.message });
  const today = todayIso();

  /**
   * Both figures come from domain/stock.ts, which is also what the PSI
   * report calls. They were computed separately here and the two screens
   * disagreed about the same product on the same day.
   */
  const onHand = onHandAsOf(movements.rows, today);
  const incoming = incomingAfter(movements.rows, today);
  const weekly = trailingWeeklySale(movements.rows, mondayOf(today), 8, mondayOf);

  const lines: StockLine[] = products.rows
    .filter((product) => product.status === "active")
    .map((product): StockLine => {
      const stock = round2(onHand.get(product.id) ?? 0);
      const weeklySale = weekly.get(product.id) ?? 0;
      const reorder = product.reorder_point;

      return {
        sku: product.sku,
        name: product.product_name,
        categoryCode: product.category_code,
        unitCode: product.unit_code,
        onHand: stock,
        reorderPoint: reorder,
        costExVat: product.standard_cost_exvat,
        valueExVat: round2(stock * product.standard_cost_exvat),
        // Over-stocked is judged against cover, not against the reorder
        // point: ten units is plenty of one product and a fortnight of
        // another, and only the sales rate tells them apart.
        level:
          stock <= 0
            ? "out"
            : reorder > 0 && stock <= reorder
              ? "low"
              : weeklySale > 0 && stock / weeklySale > 12
                ? "over"
                : "ok",
        weeklySale,
        // No cover figure on a product that has none. A negative balance
        // divided by a sales rate produces "-17.5 weeks", which reads like
        // a measurement and is not one — the stock is simply gone, and the
        // negative is a receipt that never got recorded.
        coverWeeks: stock > 0 && weeklySale > 0 ? Math.round((stock / weeklySale) * 10) / 10 : null,
        incoming: round2(incoming.get(product.id) ?? 0),
        exp: product.exp,
      };
    })
    .sort((a, b) => rank(a.level) - rank(b.level) || a.sku.localeCompare(b.sku));

  return {
    lines,
    totals: {
      skus: lines.length,
      valueExVat: round2(lines.reduce((sum, line) => sum + line.valueExVat, 0)),
      out: lines.filter((l) => l.level === "out").length,
      low: lines.filter((l) => l.level === "low").length,
      over: lines.filter((l) => l.level === "over").length,
    },
    today,
    readiness: state.readiness,
    message: state.message,
  };
}

/** Worst first — the list is a to-do, not an alphabet. */
function rank(level: StockLevel): number {
  return { out: 0, low: 1, over: 2, ok: 3 }[level];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
