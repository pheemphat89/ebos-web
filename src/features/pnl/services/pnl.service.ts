import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { closedThrough, monthStatesOf, type MonthState } from "@/domain/period";
import { exVat, toSatang } from "@/domain/vat";
import { groupOf, revenueCostCenterFor } from "../types/pnl-groups";
import {
  buildStatement,
  emptySeries,
  totalOf,
  type PnlCostCenter,
  type Scenario,
  type Series,
  type Statement,
} from "../types/pnl-statement";
import type {
  CostCenterRow,
  ExpenseRow,
  PlanLineRow,
  SalesOrderLineRow,
  SalesOrderRow,
} from "@/database/types/database.types";

/**
 * The P&L for one year, on all three bases.
 *
 * EVERYTHING IS EX-VAT.
 *
 *   * Sales are stored inc-VAT, because that is what the customer paid and
 *     what the marketplace reports. They are divided out here.
 *   * Expenses are stored ex-VAT already — amount_exvat is the invoice net
 *     of input VAT, which the business reclaims and therefore never bears.
 *   * Budget and forecast are keyed ex-VAT. Planning in gross figures
 *     would mean every variance carried a tax component nobody decided.
 *
 * Mixing the two bases on one statement overstates gross margin by about
 * seven points, every time, and the error hides because both numbers look
 * plausible on their own.
 *
 * ACTUALS ARE NEVER STORED HERE. Revenue comes from sales orders, costs
 * from posted expenses; only the plan is written back. That is the same
 * split the PSI report uses, and it is what stops the P&L disagreeing with
 * the modules it is checked against.
 */

export interface PnlReport {
  year: number;
  /** Years with data, plus the current year and whatever is selected. */
  years: number[];
  statement: Statement;
  costCenters: PnlCostCenter[];
  /** Months that already have a transaction in them. */
  monthsWithActuals: boolean[];
  /** Closed, current or future — January first. See domain/period.ts. */
  monthStates: MonthState[];
  /** Last day of the last complete month: the date actuals are good to. */
  closedThrough: string;
  readiness: DataReadiness;
  message: string | null;
  /**
   * Whether cost_centers carries pnl_group yet.
   *
   * Deliberately NOT folded into `readiness`. Without schema-06 the report
   * still classifies every seeded cost centre correctly from its code —
   * what is missing is the ability to RECLASSIFY one, and the three cost
   * centres that separate EBITDA from net profit. A page that blanked
   * itself over that would be hiding a statement it can compute perfectly
   * well.
   */
  groupingReady: boolean;
}

const REVENUE_STATUSES_EXCLUDED = new Set(["cancelled", "returned"]);

export async function getPnlReport(year: number): Promise<PnlReport> {
  const [costCenters, planLines, expenses, orders, lines] = await Promise.all([
    fetchAll<CostCenterRow>("cost_centers"),
    fetchAll<PlanLineRow>("plan_lines"),
    fetchAll<ExpenseRow>("expenses"),
    fetchAll<SalesOrderRow>("sales_orders"),
    fetchAll<SalesOrderLineRow>("sales_order_lines"),
  ]);

  const state = worst(costCenters, planLines, expenses, orders, lines);

  const groupingReady = costCenters.rows.some((cc) => cc.pnl_group != null);

  const byId = new Map<string, Series>();
  const centres: PnlCostCenter[] = costCenters.rows.map((cc) => {
    const series = emptySeries();
    byId.set(cc.id, series);
    return {
      id: cc.id,
      code: cc.code,
      nameEn: cc.name_en,
      nameTh: cc.name_th,
      group: groupOf(cc.code, cc.kind, cc.pnl_group),
      sortOrder: cc.sort_order,
      series,
    };
  });

  const idByCode = new Map(costCenters.rows.map((cc) => [cc.code, cc.id]));

  const post = (costCenterId: string | undefined, month: number, scenario: Scenario, amount: number) => {
    if (!costCenterId || month < 1 || month > 12) return;
    const series = byId.get(costCenterId);
    if (!series) return;
    series.months[month - 1][scenario] += amount;
  };

  // --- Plan -----------------------------------------------------------
  for (const line of planLines.rows) {
    if (line.year !== year) continue;
    post(line.cost_center_id, line.month, line.scenario, line.amount);
  }

  /**
   * Months carrying at least one real transaction.
   *
   * The grid dims the Act column of the rest. An empty November is not a
   * month with no profit, it is a month that has not happened, and a P&L
   * that prints a confident 0.00 there invites someone to read it as one.
   */
  const monthsWithActuals = Array.from({ length: 12 }, () => false);

  const markActual = (month: number) => {
    if (month >= 1 && month <= 12) monthsWithActuals[month - 1] = true;
  };

  // --- Actual costs ---------------------------------------------------
  // Void and draft expenses are excluded: one is a cancelled document and
  // the other has not been approved, and a P&L that counts either reports
  // money the business has not agreed to spend.
  for (const expense of expenses.rows) {
    if (expense.status !== "posted") continue;
    if (!expense.expense_date.startsWith(`${year}-`)) continue;
    const month = monthOf(expense.expense_date);
    post(expense.cost_center_id, month, "actual", expense.amount_exvat);
    markActual(month);
  }

  // --- Actual revenue -------------------------------------------------
  const linesByOrder = new Map<string, SalesOrderLineRow[]>();
  for (const line of lines.rows) {
    const bucket = linesByOrder.get(line.sales_order_id);
    if (bucket) bucket.push(line);
    else linesByOrder.set(line.sales_order_id, [line]);
  }

  for (const order of orders.rows) {
    if (!order.order_date.startsWith(`${year}-`)) continue;
    if (REVENUE_STATUSES_EXCLUDED.has(order.status)) continue;

    const month = monthOf(order.order_date);
    const net = netRevenueIncVat(order, linesByOrder.get(order.id) ?? []);
    post(idByCode.get(revenueCostCenterFor(order.channel)), month, "actual", toSatang(exVat(net)));
    markActual(month);
  }

  /**
   * The full-year estimate: what actually happened in the months that have
   * closed, plus what is planned for the ones that have not.
   *
   * Actual on its own understates the year — on the 5th of August it is
   * seven months of trading. Forecast on its own overwrites seven months
   * of fact with a plan. Neither is the number anyone wants when they ask
   * "so where does the year land"; this is.
   *
   * THE CURRENT MONTH USES FORECAST, NOT ITS OWN PART-MONTH ACTUAL. August
   * is 16% elapsed on the 5th, and adding that sliver to eleven whole
   * months would produce a year that is short by most of a month while
   * looking complete.
   *
   * Where a month has no forecast the budget stands in, because a company
   * that only ever set a budget still needs a year-end number, and falling
   * through to zero would quietly forecast a business that stops trading.
   */
  const states = monthStatesOf(year);
  for (const centre of centres) {
    for (let i = 0; i < 12; i++) {
      const month = centre.series.months[i];
      month.estimate =
        states[i] === "closed" ? month.actual : month.forecast !== 0 ? month.forecast : month.budget;
    }
    centre.series.total = totalOf(centre.series.months);
  }

  return {
    year,
    years: yearsIn(planLines.rows, expenses.rows, orders.rows, year),
    statement: buildStatement(centres),
    costCenters: centres,
    monthsWithActuals,
    monthStates: states,
    closedThrough: closedThrough(),
    readiness: state.readiness,
    message: state.message,
    groupingReady,
  };
}

/**
 * What the customer actually paid for the order, before VAT is divided out.
 *
 * Built from the LINES rather than read from grand_total_incvat. That
 * column is what the source system said the order came to — it is nullable
 * and kept for reconciliation, so a P&L built on it would report whatever
 * a marketplace export happened to contain, including nothing.
 *
 * Shipping charged to the customer is revenue; the cost of delivering is
 * an expense on the warehouse line. Netting one against the other would
 * hide both.
 *
 * Order-level discounts are deducted here because they were never charged.
 * A 100 baht coupon is not marketing spend, it is revenue that did not
 * arrive, and booking it as an expense would inflate turnover and the
 * marketing line together.
 */
function netRevenueIncVat(order: SalesOrderRow, orderLines: readonly SalesOrderLineRow[]): number {
  const goods = orderLines.reduce((sum, line) => sum + line.line_total_incvat, 0);
  return (
    goods +
    order.shipping_charge_incvat -
    order.coupon_discount_incvat -
    order.platform_discount_incvat -
    order.member_discount_incvat -
    order.point_discount_incvat
  );
}

function monthOf(isoDate: string): number {
  return Number(isoDate.slice(5, 7));
}

/**
 * The years the picker offers.
 *
 * Data years, this year, the selected year, and one either side of the
 * range — so a planner can always step forward into a year nobody has
 * budgeted yet, which is precisely when a budget gets keyed.
 */
function yearsIn(
  planLines: readonly PlanLineRow[],
  expenses: readonly ExpenseRow[],
  orders: readonly SalesOrderRow[],
  selected: number
): number[] {
  const found = new Set<number>([selected, new Date().getUTCFullYear()]);
  for (const line of planLines) found.add(line.year);
  for (const expense of expenses) found.add(Number(expense.expense_date.slice(0, 4)));
  for (const order of orders) found.add(Number(order.order_date.slice(0, 4)));

  const known = [...found].filter((y) => Number.isFinite(y) && y > 1999 && y < 2101);
  const min = Math.min(...known);
  const max = Math.max(...known);
  const all = new Set(known);
  all.add(min - 1);
  all.add(max + 1);
  return [...all].sort((a, b) => a - b);
}
