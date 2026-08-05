/**
 * The P&L statement itself: twelve months of Budget, Forecast and Actual,
 * rolled up into the lines a manager reads.
 *
 * Pure arithmetic, deliberately. The grid recomputes the whole statement
 * in the browser on every keystroke so a budget change moves gross profit
 * and EBITDA while you watch, and the export route recomputes it on the
 * server. Both call THIS function. Two implementations of "gross profit"
 * is a bug waiting for the first month they disagree.
 *
 * EVERY FIGURE HERE IS EX-VAT. Sales are stored inc-VAT and converted
 * before they reach this module; costs are invoiced ex-VAT and plans are
 * keyed ex-VAT. See src/domain/vat.ts for why the report leads with the
 * net basis.
 */

import {
  BELOW_EBITDA_GROUPS,
  GROUP_LABEL,
  OPERATING_GROUPS,
  type Bilingual,
  type PnlGroup,
} from "./pnl-groups";
import type { MonthState } from "@/domain/period";

/**
 * Budget, Forecast, Actual — in that order, everywhere.
 *
 * The order is the reading order the spec asks for and it is also the
 * chronological one: a budget is set before the year, a forecast is cut
 * during it, the actual arrives after. Left to right is earliest to
 * latest commitment, which is why the eye lands on "what happened" last.
 */
export const SCENARIOS = ["budget", "forecast", "actual", "estimate"] as const;
export type Scenario = (typeof SCENARIOS)[number];

/**
 * The three shown per month.
 *
 * Estimate is deliberately not among them: month by month it is a copy of
 * Actual for a closed month and of Forecast for an open one, so a fourth
 * monthly column would be 12 more columns of numbers already on screen.
 * It earns its place only on the year, where it is the one figure that is
 * neither a plan nor a part-year.
 */
export const MONTH_SCENARIOS = ["budget", "forecast", "actual"] as const;

/** All four, on the year column. */
export const YEAR_SCENARIOS = SCENARIOS;

export const SCENARIO_LABEL: Record<Scenario, Bilingual> = {
  budget: { en: "Bud", th: "งบ" },
  forecast: { en: "Fcst", th: "คาด" },
  actual: { en: "Act", th: "จริง" },
  estimate: { en: "Est", th: "ประมาณ" },
};

export const SCENARIO_LABEL_LONG: Record<Scenario, Bilingual> = {
  budget: { en: "Budget", th: "งบประมาณ" },
  forecast: { en: "Forecast", th: "คาดการณ์" },
  actual: { en: "Actual", th: "ยอดจริง" },
  estimate: { en: "Full-year estimate", th: "ประมาณการทั้งปี" },
};

/** Budget and forecast are keyed by hand; the other two are derived. */
export const EDITABLE_SCENARIOS: readonly Scenario[] = ["budget", "forecast"];

export const MONTHS = 12;

export type Triple = Record<Scenario, number>;

export interface Series {
  /** Twelve entries, January at index 0. */
  months: Triple[];
  total: Triple;
}

export function emptyTriple(): Triple {
  return { budget: 0, forecast: 0, actual: 0, estimate: 0 };
}

export function emptySeries(): Series {
  return { months: Array.from({ length: MONTHS }, emptyTriple), total: emptyTriple() };
}

function combine(a: Series, b: Series, op: (x: number, y: number) => number): Series {
  const months = a.months.map((month, i) => ({
    budget: op(month.budget, b.months[i].budget),
    forecast: op(month.forecast, b.months[i].forecast),
    actual: op(month.actual, b.months[i].actual),
    estimate: op(month.estimate, b.months[i].estimate),
  }));
  return { months, total: totalOf(months) };
}

/**
 * The year column is the sum of the twelve months, never a separately
 * sourced figure. A total that can disagree with the row it tops is worse
 * than no total at all.
 */
export function totalOf(months: readonly Triple[]): Triple {
  return months.reduce<Triple>(
    (sum, month) => ({
      budget: sum.budget + month.budget,
      forecast: sum.forecast + month.forecast,
      actual: sum.actual + month.actual,
      estimate: sum.estimate + month.estimate,
    }),
    emptyTriple()
  );
}

export function addSeries(a: Series, b: Series): Series {
  return combine(a, b, (x, y) => x + y);
}

export function subtractSeries(a: Series, b: Series): Series {
  return combine(a, b, (x, y) => x - y);
}

export function sumSeries(list: readonly Series[]): Series {
  return list.reduce(addSeries, emptySeries());
}

/** A cost centre with its twelve months on all three bases. */
export interface PnlCostCenter {
  id: string;
  code: string;
  nameEn: string;
  nameTh: string;
  group: PnlGroup;
  sortOrder: number;
  series: Series;
}

/**
 * How a row is drawn, not what it means. `detail` rows take input;
 * `subtotal` rows are a group added up; `headline` rows are the four
 * figures somebody actually reports upward.
 */
export type RowWeight = "detail" | "subtotal" | "headline";

export interface StatementRow {
  id: string;
  weight: RowWeight;
  label: Bilingual;
  series: Series;
  /** The cost centre the editable cells write to, where there is one. */
  costCenterId?: string;
  /** The cost centre's code, for the row label. */
  code?: string;
  /** Whether to print the % to revenue line beneath this row. */
  percentToRevenue: boolean;
  /** Blank line above, to group the statement visually. */
  spaceBefore?: boolean;
  /** The group row this line sits under. Set on detail rows only. */
  parent?: string;
  /** How many detail rows follow. Set on group rows that can be folded. */
  childCount?: number;
}

export interface Statement {
  rows: StatementRow[];
  /** The denominator every percentage on the statement is taken against. */
  revenue: Series;
}

/**
 * Percentage of ex-VAT revenue, as a ratio.
 *
 * Null rather than zero when there is no revenue. A month with no sales
 * has no meaningful cost ratio, and printing "0.0%" beside a real expense
 * asserts something false — that the cost was nothing relative to income.
 * The grid renders null as an em dash.
 */
export function percentOf(value: number, revenue: number): number | null {
  if (revenue === 0) return null;
  return value / revenue;
}

/**
 * Builds the statement from classified cost centres.
 *
 * The shape is fixed, not data-driven, because a P&L is not a list of
 * groups — it is a specific sequence of subtractions that has to happen in
 * a specific order for gross profit and EBITDA to mean what those words
 * mean. What the data decides is which detail rows appear under each
 * heading, and whether the bridge from EBITDA to net profit is shown at
 * all.
 */
export function buildStatement(costCenters: readonly PnlCostCenter[]): Statement {
  const byGroup = (group: PnlGroup): PnlCostCenter[] =>
    costCenters
      .filter((cc) => cc.group === group)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));

  const rows: StatementRow[] = [];

  /**
   * Emits a group — TOTAL FIRST, then the lines that make it up — and
   * returns the total.
   *
   * Totals lead because that is the order the statement is read in. A
   * reader scanning for gross margin wants Marketing Expense, not four
   * line items they have to add up before they know whether to care; the
   * detail is what you drop into once the total has told you to. It also
   * means folding a group away leaves the number that matters on screen,
   * rather than the heading of something now invisible.
   *
   * A GROUP WITH ONE COST CENTRE IS THAT COST CENTRE. Emitting both would
   * print "Cost of Goods Sold" twice with identical figures — a total and
   * a detail row that is a copy of it — which is how a statement teaches
   * its reader to stop trusting totals. The single row carries the group's
   * name, keeps the cost centre behind it, and stays editable.
   */
  const emitGroup = (
    group: PnlGroup,
    options: { id?: string; label?: Bilingual; weight?: RowWeight } = {}
  ): Series => {
    const members = byGroup(group);
    const id = options.id ?? group;
    const label = options.label ?? GROUP_LABEL[group];
    const weight = options.weight ?? "subtotal";
    const start = rows.length;

    if (members.length === 1) {
      rows.push({
        id,
        weight,
        label,
        series: members[0].series,
        costCenterId: members[0].id,
        code: members[0].code,
        percentToRevenue: true,
      });
    } else {
      rows.push({
        id,
        weight,
        label,
        series: sumSeries(members.map((cc) => cc.series)),
        percentToRevenue: true,
        childCount: members.length,
      });

      for (const cc of members) {
        rows.push({
          id: `cc:${cc.id}`,
          weight: "detail",
          label: { en: cc.nameEn, th: cc.nameTh },
          series: cc.series,
          costCenterId: cc.id,
          code: cc.code,
          percentToRevenue: false,
          parent: id,
        });
      }
    }

    // Every block but the first gets a gap above it.
    if (start > 0) rows[start].spaceBefore = true;
    return rows[start].series;
  };

  const revenue = emitGroup("revenue", {
    id: "revenue",
    // Prints as 100.0%, which is the point: it names the denominator the
    // rest of the column is measured against instead of leaving the
    // reader to infer it.
    label: { en: "Total Revenue (ex-VAT)", th: "รายได้รวม (ไม่รวม VAT)" },
    weight: "headline",
  });

  const cogs = emitGroup("cogs");

  const grossProfit = subtractSeries(revenue, cogs);
  rows.push({
    id: "gross_profit",
    weight: "headline",
    label: { en: "Gross Profit", th: "กำไรขั้นต้น" },
    series: grossProfit,
    percentToRevenue: true,
  });

  const operatingExpense = sumSeries(OPERATING_GROUPS.map((group) => emitGroup(group)));
  rows.push({
    id: "operating_expense",
    weight: "subtotal",
    label: { en: "Total Operating Expense", th: "รวมค่าใช้จ่ายดำเนินงาน" },
    series: operatingExpense,
    percentToRevenue: true,
    spaceBefore: true,
  });

  /**
   * EBITDA = gross profit less operating expense.
   *
   * Which is only true because depreciation, interest and tax are held out
   * of the three operating groups — that separation is the entire job of
   * cost_centers.pnl_group, and without it this line would silently be
   * plain operating profit wearing a better name.
   */
  const ebitda = subtractSeries(grossProfit, operatingExpense);
  rows.push({
    id: "ebitda",
    weight: "headline",
    label: { en: "EBITDA", th: "EBITDA" },
    series: ebitda,
    percentToRevenue: true,
  });

  /**
   * The bridge from EBITDA to net profit.
   *
   * Groups with nothing in them are skipped entirely rather than printed
   * as three zero rows. A business with no borrowings has no interest
   * line, and a statement that shows one is inviting the reader to wonder
   * what happened to it.
   */
  const belowPresent = BELOW_EBITDA_GROUPS.filter((group) => byGroup(group).length > 0);
  const belowTotal = sumSeries(belowPresent.map((group) => emitGroup(group)));

  const netProfit = subtractSeries(ebitda, belowTotal);
  rows.push({
    id: "net_profit",
    weight: "headline",
    label: { en: "Net Profit", th: "กำไรสุทธิ" },
    series: netProfit,
    percentToRevenue: true,
    // With a bridge above it the gap is already there; without one, net
    // profit would otherwise sit flush against EBITDA and read as a
    // continuation of it rather than the bottom line.
    spaceBefore: belowPresent.length === 0,
  });

  return { rows, revenue };
}

/**
 * Whether the statement can tell EBITDA and net profit apart.
 *
 * False means nothing is posted below the EBITDA line, so the two rows
 * carry the same number. That is arithmetically correct and worth saying
 * out loud, because a reader who does not know why will assume the report
 * is broken.
 */
/**
 * Whether more is better on this line.
 *
 * A variance report is unreadable without it: revenue 10% above budget and
 * marketing 10% above budget are the same arithmetic and opposite news,
 * and colouring both green is how a planning screen teaches people to stop
 * reading the colours.
 */
const PROFIT_ROWS = new Set(["gross_profit", "ebitda", "net_profit"]);

export function higherIsBetter(row: StatementRow): boolean {
  return row.id === "revenue" || row.parent === "revenue" || PROFIT_ROWS.has(row.id);
}

/**
 * Actual for the closed months only, and the plan for the same months.
 *
 * Comparing a seven-month actual against a twelve-month budget is the
 * single most common way a planning report is read wrongly, so this
 * function never offers the option: both sides are cut at the same place.
 */
export function toDate(series: Series, monthStates: readonly MonthState[]): Triple {
  return totalOf(series.months.filter((_, index) => monthStates[index] === "closed"));
}

export function ebitdaEqualsNetProfit(statement: Statement): boolean {
  const ebitda = statement.rows.find((row) => row.id === "ebitda");
  const net = statement.rows.find((row) => row.id === "net_profit");
  if (!ebitda || !net) return false;
  return SCENARIOS.every((scenario) => ebitda.series.total[scenario] === net.series.total[scenario]);
}
