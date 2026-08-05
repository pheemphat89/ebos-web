import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { onHandAsOf, trailingWeeklySale } from "@/domain/stock";
import {
  anchorForYear,
  buildWindow,
  mondayOf,
  todayIso,
  WEEKS_BACK,
  WEEKS_FORWARD,
  type PsiWeek,
} from "../types/psi-week";
import { judge, DEFAULT_KPI, type PsiKpi, type PsiStatus, type PsiVerdict } from "../types/psi-status";
import { rollForward, type ProjectionWeek } from "../types/psi-project";
import type {
  InventoryMovementRow,
  PsiCategorySettingRow,
  PsiPlanWeekRow,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
} from "@/database/types/database.types";

/**
 * The PSI report.
 *
 * P, S and I are not stored. They are derived from the modules that own
 * them — purchase orders, sales orders and the inventory ledger — so the
 * report can never disagree with the screens a user would check it
 * against. The only thing this feature stores is intent: what a planner
 * means to buy and sell in weeks that have not happened yet.
 *
 * WHERE EACH NUMBER COMES FROM
 *
 *   Past weeks (the week has ended)
 *     P  inventory_movements of type "purchase" — what actually arrived,
 *        not what was ordered. An order that never landed did not add
 *        stock, and showing it as though it did makes the I column a lie.
 *     S  inventory_movements of type "sale" — already excludes cancelled
 *        and returned orders, because those never left the shelf.
 *     I  the running balance of the whole ledger at the end of the week.
 *
 *   Current and future weeks
 *     P  outstanding quantity on purchase orders expected that week, plus
 *        any planned purchase not yet turned into a PO.
 *     S  the planned sale if somebody keyed one, otherwise the trailing
 *        eight-week average — a forecast, clearly marked as one.
 *     I  the previous week's closing plus P minus S.
 *
 * ONE HONEST GAP. For past weeks I is the true ledger balance, so in a
 * week containing a stock adjustment or a customer return, I will not
 * equal previous + P - S. That is the point of an adjustment: it is
 * movement that is neither a purchase nor a sale. Forcing the arithmetic
 * to close would mean hiding the adjustment inside one of the other two
 * columns, where nobody would ever find it.
 */

export interface PsiCell {
  weekStart: string;
  /**
   * The part of P the planner does not key: goods already received this
   * week plus quantity outstanding on purchase orders. For a finished
   * week it is simply what arrived.
   *
   * Split out because the grid recomputes the I column live while
   * somebody types, and it can only do that if it knows which half of the
   * number the keyboard controls. Total P is always base + plan.
   */
  basePurchase: number;
  /** What S falls back to when nothing is planned — actuals, or the forecast. */
  baseSale: number;
  purchase: number;
  sale: number;
  /** Stock at the end of the week. Negative means a projected stockout. */
  closing: number;
  /**
   * No per-cell status here on purpose. The grid recomputes the closing
   * balance live as somebody types, so a status shipped from the server
   * would be describing a figure that is no longer on screen. It calls
   * judge() itself, with the same inputs.
   */
  /** True when the week has ended and the figures are transactions, not intent. */
  isActual: boolean;
  /** Quantity arriving on real purchase orders. Part of `purchase`. */
  poQuantity: number;
  /** PO numbers behind `poQuantity`, so a cell can explain itself. */
  poNos: string[];
  /** The keyed plan, or null when nobody has planned this week. */
  plan: { purchase: number; sale: number; convertedToPo: boolean } | null;
}

export interface PsiProductRow {
  productId: string;
  sku: string;
  productName: string;
  modelName: string;
  unitCode: string;
  supplierId: string | null;
  supplierCode: string;
  supplierName: string;
  standardCostExVat: number;
  exp: string | null;
  /** Stock at the moment the window opens, before the first column. */
  openingStock: number;
  /** Stock on hand today, straight from the ledger. */
  stockOnHand: number;
  avgWeeklySale: number;
  /** The recommendation as of now, which is what the row badge shows. */
  verdict: PsiVerdict;
  cells: PsiCell[];
}

export interface PsiCategoryGroup {
  categoryId: string;
  code: string;
  nameEn: string;
  nameTh: string;
  kpi: PsiKpi;
  /** False when the category has no settings row yet and defaults are in use. */
  kpiIsDefault: boolean;
  rows: PsiProductRow[];
}

export interface PsiReport {
  weeks: PsiWeek[];
  groups: PsiCategoryGroup[];
  /** How many products sit in each status right now. */
  summary: Record<PsiStatus, number>;
  today: string;
  year: number;
  years: number[];
  weeksBack: number;
  readiness: DataReadiness;
  message: string | null;
  /**
   * Whether the two tables from schema-04-psi.sql exist.
   *
   * Their absence is deliberately NOT folded into `readiness`. Every
   * actual figure in this report — P, S and I — comes from purchase
   * orders, sales and the stock ledger, none of which need schema-04. A
   * report that blanked itself because the planning tables are missing
   * would hide data it can read perfectly well, and leave the reader with
   * no way to tell that from an empty business.
   *
   * What is genuinely unavailable is saving: plans and category KPIs have
   * nowhere to go, so the grid runs on default thresholds and read-only.
   */
  planningReady: boolean;
  planningMessage: string | null;
}

export interface PsiOptions {
  /** Which year the window is centred on. Defaults to the current year. */
  year?: number;
  /** How many weeks of history to show. Raised by the "earlier" control. */
  weeksBack?: number;
}

/** Weeks of history the trailing sales average is taken over. */
const AVERAGE_OVER_WEEKS = 8;

function toKpi(row: PsiCategorySettingRow | undefined): PsiKpi {
  if (!row) return DEFAULT_KPI;
  return {
    minCoverWeeks: row.min_cover_weeks,
    targetCoverWeeks: row.target_cover_weeks,
    overCoverWeeks: row.over_cover_weeks,
    expAlertDays: row.exp_alert_days,
  };
}

export async function getPsiReport(options: PsiOptions = {}): Promise<PsiReport> {
  const today = todayIso();
  const currentYear = Number(today.slice(0, 4));
  const year = options.year ?? currentYear;
  const weeksBack = Math.max(WEEKS_BACK, Math.min(options.weeksBack ?? WEEKS_BACK, 260));

  const [products, movements, poLines, pos, plans, kpis] = await Promise.all([
    getProducts(),
    fetchAll<InventoryMovementRow>("inventory_movements"),
    fetchAll<PurchaseOrderLineRow>("purchase_order_lines"),
    fetchAll<PurchaseOrderRow>("purchase_orders"),
    fetchAll<PsiPlanWeekRow>("psi_plan_weeks"),
    fetchAll<PsiCategorySettingRow>("psi_category_settings"),
  ]);

  // The planning tables are held apart from the readiness of everything
  // else — see the note on PsiReport.planningReady. Any other failure
  // (no session, no core schema) still fails the whole report, because
  // without those there is nothing to show.
  const state = worst(
    { readiness: products.readiness, message: products.message },
    movements,
    poLines,
    pos
  );

  const planningReady = plans.readiness === "ok" && kpis.readiness === "ok";
  const planningMessage = planningReady
    ? null
    : state.readiness === "ok"
      ? (plans.message ?? kpis.message)
      : null;

  const weeks = buildWindow(anchorForYear(year, today), today, weeksBack, WEEKS_FORWARD);
  const windowStart = weeks[0]?.start ?? mondayOf(today);
  const currentMonday = mondayOf(today);

  /**
   * Which column a date belongs to. Built once from the window rather than
   * recomputed per row: with a few thousand movements and 33 columns, a
   * lookup beats a scan, and more importantly it means one definition of
   * "which week is this" for every table read below.
   */
  const columnOf = new Map<string, number>();
  weeks.forEach((week, index) => columnOf.set(week.start, index));
  const indexFor = (isoDate: string | null): number | undefined =>
    isoDate ? columnOf.get(mondayOf(isoDate)) : undefined;

  // ---- Actuals from the inventory ledger -----------------------------

  const byProduct = new Map<
    string,
    {
      opening: number;
      onHand: number;
      purchase: number[];
      sale: number[];
      closing: number[];
    }
  >();

  const blank = () => ({
    opening: 0,
    onHand: 0,
    purchase: new Array<number>(weeks.length).fill(0),
    sale: new Array<number>(weeks.length).fill(0),
    closing: new Array<number>(weeks.length).fill(0),
  });

  for (const product of products.rows) byProduct.set(product.id, blank());

  /**
   * The trailing average, and stock on hand as at today, both come from
   * domain/stock.ts — the same functions the Inventory overview calls.
   * They used to be written twice and disagreed: 0.50 a week here against
   * 0.25 there, on the same product, on the same day.
   */
  const weeklySaleByProduct = trailingWeeklySale(
    movements.rows,
    currentMonday,
    AVERAGE_OVER_WEEKS,
    mondayOf
  );
  const onHandByProduct = onHandAsOf(movements.rows, today);

  for (const move of movements.rows) {
    const acc = byProduct.get(move.product_id);
    if (!acc) continue; // A movement for an archived or deleted product.

    acc.onHand += move.quantity_delta;
    if (move.moved_at < windowStart) acc.opening += move.quantity_delta;

    const column = indexFor(move.moved_at);
    if (column === undefined) continue;

    if (move.movement_type === "purchase") acc.purchase[column] += move.quantity_delta;
    if (move.movement_type === "sale") acc.sale[column] -= move.quantity_delta; // deltas are negative
    // Every movement type counts toward the closing balance, including the
    // adjustments and returns that appear in neither P nor S.
    acc.closing[column] += move.quantity_delta;
  }

  // ---- Outstanding purchase orders -----------------------------------

  const poById = new Map(pos.rows.map((po) => [po.id, po]));

  /** Per product, per column: quantity still to arrive, and from which POs. */
  const incoming = new Map<string, { qty: number[]; nos: string[][] }>();
  const emptyIncoming = () => ({
    qty: new Array<number>(weeks.length).fill(0),
    nos: Array.from({ length: weeks.length }, () => [] as string[]),
  });

  for (const line of poLines.rows) {
    const po = poById.get(line.purchase_order_id);
    if (!po || po.po_status === "cancelled") continue;

    const outstanding = line.quantity_ordered - line.quantity_received;
    if (outstanding <= 0) continue; // Already received; the ledger has it.

    /**
     * Overdue orders are pulled into the current week rather than shown in
     * the past week they were promised for. A past column states what
     * happened, and a delivery that has not arrived did not happen. The
     * goods are still coming, so the planner needs them counted somewhere
     * — and the soonest week they could realistically land is this one.
     */
    const expected = po.expected_date ?? po.order_date;
    const column = indexFor(expected < currentMonday ? currentMonday : expected);
    if (column === undefined) continue;

    const acc = incoming.get(line.product_id) ?? emptyIncoming();
    acc.qty[column] += outstanding;
    if (!acc.nos[column].includes(po.po_no)) acc.nos[column].push(po.po_no);
    incoming.set(line.product_id, acc);
  }

  // ---- The keyed plan -------------------------------------------------

  const planByKey = new Map<string, PsiPlanWeekRow>();
  for (const plan of plans.rows) {
    planByKey.set(`${plan.product_id}|${plan.week_start}`, plan);
  }

  // ---- Assemble ------------------------------------------------------

  const kpiByCategory = new Map(kpis.rows.map((k) => [k.category_id, k]));
  const summary: Record<PsiStatus, number> = {
    order_now: 0,
    order_soon: 0,
    ok: 0,
    over: 0,
    expire_soon: 0,
  };

  const groups = new Map<string, PsiCategoryGroup>();

  for (const product of products.rows) {
    if (product.status !== "active") continue;

    const acc = byProduct.get(product.id)!;
    const inbound = incoming.get(product.id);

    const avgWeeklySale = weeklySaleByProduct.get(product.id) ?? 0;

    const categoryId = product.category_id ?? "";
    const kpi = toKpi(kpiByCategory.get(categoryId));

    // Running the ledger, the orders and the plan into the one shape the
    // roll-forward understands. Everything above this point is reading;
    // everything below is the arithmetic the grid re-runs in the browser.
    const inputs: ProjectionWeek[] = weeks.map((week, index) => {
      const plan = planByKey.get(`${product.id}|${week.start}`);

      /**
       * Receipts already in the ledger for this column.
       *
       * Applied to EVERY week that is not history, not just the current
       * one. A receipt keyed with a future date — which is a data-entry
       * slip, but one that happens — is in the ledger and no longer
       * outstanding on its PO, so counting it only for the current week
       * made those units vanish from P while still sitting in stock on
       * hand. That is how PSI came to disagree with the Inventory screen
       * about the same product on the same day.
       */
      const alreadyReceived = week.isPast ? 0 : acc.purchase[index];

      return {
        isActual: week.isPast,
        actualClosing: 0, // Filled by the running total below.
        actualPurchase: acc.purchase[index],
        actualSale: acc.sale[index],
        basePurchase: alreadyReceived + (inbound?.qty[index] ?? 0),
        // Forecasting the current week below what it has already sold
        // would understate the week the planner is standing in, which is
        // the one they are about to act on.
        baseSale: week.isCurrent ? Math.max(acc.sale[index], avgWeeklySale) : avgWeeklySale,
        // A plan already turned into a PO is counted in basePurchase.
        plannedPurchase: plan && !plan.purchase_order_id ? plan.planned_purchase : 0,
        plannedSale: plan?.planned_sale ?? 0,
      };
    });

    // The ledger closing balance for each finished week. Finished weeks
    // always precede the rest of the window, so one pass carries the
    // balance forward correctly and stops where history stops.
    let ledger = acc.opening;
    for (const [index, input] of inputs.entries()) {
      if (!input.isActual) break;
      ledger += acc.closing[index];
      input.actualClosing = ledger;
    }

    const projected = rollForward(acc.opening, inputs);

    const cells: PsiCell[] = weeks.map((week, index) => {
      const plan = planByKey.get(`${product.id}|${week.start}`);
      const view = projected[index];
      return {
        weekStart: week.start,
        basePurchase: round2(inputs[index].basePurchase),
        baseSale: round2(inputs[index].baseSale),
        purchase: view.purchase,
        sale: view.sale,
        closing: view.closing,
        isActual: week.isPast,
        poQuantity: round2(inbound?.qty[index] ?? 0),
        poNos: inbound?.nos[index] ?? [],
        plan: plan
          ? {
              purchase: plan.planned_purchase,
              sale: plan.planned_sale,
              convertedToPo: Boolean(plan.purchase_order_id),
            }
          : null,
      };
    });

    /**
     * The row badge is judged on the close of the CURRENT week, not on
     * the close of the window and not on stock on hand this second.
     *
     * Not the window, because "you will be short in four months if
     * nothing changes" is a forecast, and dressing it up as an alert
     * makes every alert ignorable. Not today's stock either, because that
     * ignores the pallet arriving on Friday — and telling a buyer to
     * reorder something already on its way is how a shortage becomes a
     * double order.
     */
    const currentIndex = weeks.findIndex((w) => w.isCurrent);
    const stockNow =
      currentIndex >= 0 ? cells[currentIndex].closing : (onHandByProduct.get(product.id) ?? 0);
    const verdict = judge({ stock: stockNow, avgWeeklySale, exp: product.exp, today, kpi });
    summary[verdict.status] += 1;

    const group = groups.get(categoryId) ?? {
      categoryId,
      code: product.category_code || "—",
      nameEn: product.category_name_en || "Uncategorised",
      nameTh: product.category_name_th || "ไม่ระบุหมวดหมู่",
      kpi,
      kpiIsDefault: !kpiByCategory.has(categoryId),
      rows: [],
    };

    group.rows.push({
      productId: product.id,
      sku: product.sku,
      productName: product.product_name,
      modelName: product.model_name,
      unitCode: product.unit_code,
      supplierId: product.supplier_id,
      supplierCode: product.supplier_code,
      supplierName: product.supplier_name,
      standardCostExVat: product.standard_cost_exvat,
      exp: product.exp,
      openingStock: round2(acc.opening),
      // As at today, not the sum of every row in the ledger — see
      // domain/stock.ts on why the upper bound matters.
      stockOnHand: round2(onHandByProduct.get(product.id) ?? 0),
      avgWeeklySale,
      verdict,
      cells,
    });

    groups.set(categoryId, group);
  }

  return {
    weeks,
    groups: [...groups.values()].sort((a, b) => a.code.localeCompare(b.code)),
    summary,
    today,
    year,
    years: availableYears(movements.rows, pos.rows, currentYear),
    weeksBack,
    readiness: state.readiness,
    message: state.message,
    planningReady,
    planningMessage,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Years the picker offers.
 *
 * Derived from the data rather than hardcoded, plus next year — a planner
 * in December needs to look at January, and a list that stops at the last
 * transaction would not let them.
 */
function availableYears(
  movements: InventoryMovementRow[],
  pos: PurchaseOrderRow[],
  currentYear: number
): number[] {
  const years = new Set<number>([currentYear, currentYear + 1]);
  for (const m of movements) years.add(Number(m.moved_at.slice(0, 4)));
  for (const po of pos) years.add(Number(po.order_date.slice(0, 4)));
  return [...years].filter((y) => Number.isFinite(y)).sort((a, b) => b - a);
}
