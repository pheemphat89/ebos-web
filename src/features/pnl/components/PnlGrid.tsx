"use client";

import { Fragment, useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { formatPercent } from "@/lib/format";
import { tr, type Lang } from "@/lib/i18n";
import { savePnlPlanAction } from "../actions/pnl.actions";
import { idlePnlSave } from "../actions/state";
import {
  buildStatement,
  ebitdaEqualsNetProfit,
  EDITABLE_SCENARIOS,
  MONTH_SCENARIOS,
  percentOf,
  SCENARIOS,
  SCENARIO_LABEL,
  SCENARIO_LABEL_LONG,
  totalOf,
  YEAR_SCENARIOS,
  type PnlCostCenter,
  type Scenario,
  type StatementRow,
  type Triple,
} from "../types/pnl-statement";
import type { MonthState } from "@/domain/period";
import type { PnlReport } from "../services/pnl.service";

/**
 * The P&L grid.
 *
 * Three columns per month, in the order Budget, Forecast, Actual, plus a
 * year column in the same shape. That is 39 numeric columns, which does
 * not fit on any screen and is not supposed to: a P&L is read by scrolling
 * along a line, and the line item stays frozen on the left while you do.
 *
 * EVERY FIGURE IS EX-VAT — see the service for why the whole statement has
 * to sit on one basis.
 *
 * Budget and Forecast take input. Actual never does. The subtotals are
 * recomputed in the browser from whatever is in the boxes, using the same
 * buildStatement the server used, so keying a marketing budget moves
 * EBITDA and the % to revenue underneath it before anything is saved.
 * Someone setting a budget is asking "what does that do to the bottom
 * line", and an answer that needs a round trip is an answer they get by
 * saving numbers they have not decided on yet.
 */

/** Frozen line-item column. The sticky offsets below must match it. */
const LABEL_COL = "w-[142px] min-w-[142px] sm:w-[236px] sm:min-w-[236px]";
const CELL_W = 66;

type Period = "year" | "h1" | "h2";

const PERIOD_MONTHS: Record<Period, number[]> = {
  year: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  h1: [1, 2, 3, 4, 5, 6],
  h2: [7, 8, 9, 10, 11, 12],
};

const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function PnlGrid({
  lang,
  report,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  report: PnlReport;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const router = useRouter();
  const [state, formAction] = useActionState(savePnlPlanAction, idlePnlSave);

  const [editMode, setEditMode] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [period, setPeriod] = useState<Period>("year");
  const [showPercent, setShowPercent] = useState(true);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  /**
   * A successful save clears the pending edits: the server has them and
   * the page has revalidated, so keeping them would paint the old typing
   * over the figures that were just saved.
   *
   * Adjusted during render rather than in an effect — this is state
   * derived from the action result, and React re-renders before touching
   * the DOM, so the intermediate pass is never visible.
   */
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setEdits({});
      setEditMode(false);
    }
  }

  const statement = useMemo(
    () => buildStatement(applyEdits(report.costCenters, edits, report.monthStates)),
    [report.costCenters, edits, report.monthStates]
  );

  const months = PERIOD_MONTHS[period];
  const touched = Object.keys(edits);
  const sameEbitda = ebitdaEqualsNetProfit(statement);

  /**
   * Folded groups.
   *
   * Hiding a row never touches `edits`, and the hidden inputs that carry a
   * save are rendered outside the table — so folding a group away with
   * unsaved typing in it keeps the typing, and the counter beside Save
   * keeps saying how much of it there is.
   */
  const foldable = statement.rows.filter((row) => row.childCount);
  const allFolded = foldable.length > 0 && foldable.every((row) => collapsed.has(row.id));

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setCollapsed(allFolded ? new Set() : new Set(foldable.map((row) => row.id)));

  const visible = statement.rows.filter((row) => !row.parent || !collapsed.has(row.parent));

  /**
   * One flat list of columns, so the header, the figures and the % row
   * cannot drift out of step. Months carry three scenarios; the year
   * column carries four, because Estimate only means something over a
   * whole year.
   */
  const columns: { month: number; scenario: Scenario }[] = [
    ...months.flatMap((month) => MONTH_SCENARIOS.map((scenario) => ({ month, scenario }))),
    ...YEAR_SCENARIOS.map((scenario) => ({ month: 0, scenario })),
  ];

  const goYear = (year: number) => router.push(`/reports/pnl?year=${year}`);

  const cellKey = (scenario: Scenario, month: number, costCenterId: string) =>
    `${scenario}|${month}|${costCenterId}`;

  const boxValue = (row: StatementRow, scenario: Scenario, month: number): string => {
    const key = cellKey(scenario, month, row.costCenterId!);
    const edit = edits[key];
    if (edit !== undefined) return edit;
    const amount = row.series.months[month - 1][scenario];
    return amount === 0 ? "" : String(amount);
  };

  const setCell = (row: StatementRow, scenario: Scenario, month: number, value: string) => {
    setEdits((prev) => ({ ...prev, [cellKey(scenario, month, row.costCenterId!)]: value }));
  };

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="year" value={report.year} />

      {/*
        One control bar: period on the left, Edit and Save on the right —
        the same arrangement as the PSI grid, so the two reports do not
        teach different habits. Sticky because the statement runs past a
        screen and a Save button that scrolls away is a Save button people
        forget to press.

        The negative `top` is not a nudge. A sticky offset of 0 lands the
        bar below the scroll container's padding — 16px here, 24 on desktop
        — and rows then slide through that gap above the bar, which reads
        as a rendering fault. These two values track `main`'s p-4 / lg:p-6.
      */}
      <div
        className="sticky -top-4 lg:-top-6 z-40 -mx-4 px-4 py-2 border-b lg:-mx-6 lg:px-6"
        style={{ backgroundColor: "var(--color-canvas)", borderColor: "var(--border)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => goYear(report.year - 1)}
            aria-label={th ? "ปีก่อนหน้า" : "Previous year"}
            className="h-9 px-2.5 rounded-lg border text-sm font-medium"
            style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
          >
            ◀
          </button>

          <select
            aria-label={th ? "ปี" : "Year"}
            value={report.year}
            onChange={(e) => goYear(Number(e.target.value))}
            className="h-9 px-2 rounded-lg border text-sm font-semibold"
            style={{
              backgroundColor: "var(--muted)",
              borderColor: "var(--border)",
              color: "var(--foreground)",
            }}
          >
            {report.years.map((year) => (
              <option key={year} value={year}>
                {th ? year + 543 : year}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => goYear(report.year + 1)}
            aria-label={th ? "ปีถัดไป" : "Next year"}
            className="h-9 px-2.5 rounded-lg border text-sm font-medium"
            style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
          >
            ▶
          </button>

          {/* Halves rather than a month picker: 39 columns is a lot on a
              phone, and half a year is the smallest slice anyone actually
              compares. Hiding columns never hides an edit — the boxes keep
              their values and only touched cells are posted. */}
          <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: "var(--border)" }}>
            {(["year", "h1", "h2"] as Period[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPeriod(option)}
                className="h-9 px-2 sm:px-2.5 text-xs font-medium"
                style={
                  period === option
                    ? { backgroundColor: "var(--primary)", color: "#fff" }
                    : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }
                }
              >
                {option === "year" ? (th ? "ทั้งปี" : "Year") : option.toUpperCase()}
              </button>
            ))}
          </div>

          {foldable.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap"
              style={{ borderColor: "var(--border)", color: "var(--primary)" }}
            >
              {allFolded
                ? th
                  ? "▼ กางทั้งหมด"
                  : "▼ Expand all"
                : th
                  ? "▶ ย่อทั้งหมด"
                  : "▶ Collapse all"}
            </button>
          )}

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <a
              href={`/reports/pnl/export?year=${report.year}`}
              className="h-9 px-2.5 sm:px-3 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap flex items-center"
              style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
            >
              {th ? "Excel" : "Excel"}
            </a>

            <button
              type="button"
              aria-pressed={editMode}
              disabled={disabled}
              title={disabledReason}
              onClick={() => setEditMode((on) => !on)}
              className="h-9 px-3 rounded-lg border text-sm font-semibold whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              style={
                editMode
                  ? { backgroundColor: "#eff6ff", borderColor: "var(--primary)", color: "var(--primary)" }
                  : { borderColor: "var(--border)", color: "var(--foreground)" }
              }
            >
              {editMode ? (th ? "กำลังแก้ไข" : "Editing") : th ? "แก้ไข" : "Edit"}
            </button>

            <SaveButton lang={lang} count={touched.length} disabled={disabled || touched.length === 0} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
          <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: "var(--muted-foreground)" }}>
            <input
              type="checkbox"
              checked={showPercent}
              onChange={(e) => setShowPercent(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            {th ? "% ต่อรายได้" : "% to revenue"}
          </label>

          <span className="text-xs" style={{ color: touched.length > 0 ? "#b45309" : "var(--muted-foreground)" }}>
            {disabledReason ??
              (touched.length > 0
                ? th
                  ? `แก้ไขแล้ว ${touched.length} ช่อง ยังไม่ได้บันทึก`
                  : `${touched.length} cell${touched.length === 1 ? "" : "s"} changed, not saved yet`
                : editMode
                  ? th
                    ? "แก้ได้เฉพาะช่อง งบ และ คาด ของแถวย่อย — ยอดจริงมาจากรายการขายและค่าใช้จ่ายที่บันทึกแล้ว"
                    : "Only the Bud and Fcst boxes on detail rows. Actuals come from sales orders and posted expenses."
                  : th
                    ? "ทุกตัวเลขไม่รวม VAT"
                    : "Every figure is ex-VAT.")}
          </span>
        </div>
      </div>

      {state.error && (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
          {th
            ? `บันทึก ${state.saved} ช่อง${state.cleared > 0 ? ` ลบ ${state.cleared} ช่อง` : ""}`
            : `Saved ${state.saved} cell${state.saved === 1 ? "" : "s"}${state.cleared > 0 ? `, cleared ${state.cleared}` : ""}.`}
        </p>
      )}

      {/* Only touched cells are submitted. Posting the whole grid would
          rewrite every plan line on every save, including the ones a
          colleague changed while this page was open. */}
      {touched.map((key) => (
        <Fragment key={key}>
          <input type="hidden" name="cell_key" value={key} />
          <input type="hidden" name="cell_amount" value={edits[key]} />
        </Fragment>
      ))}

      <div
        className="rounded-xl border overflow-x-auto overscroll-x-contain"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <table className="text-xs border-collapse">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              <th
                rowSpan={2}
                className={`sticky left-0 z-30 text-left px-2 sm:px-3 py-2 font-semibold align-bottom ${LABEL_COL}`}
                style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
              >
                {th ? "รายการ" : "Line item"}
              </th>
              {months.map((month) => {
                const state = report.monthStates[month - 1];
                return (
                  <th
                    key={month}
                    colSpan={3}
                    className="px-1 py-1.5 font-semibold text-center border-l"
                    style={{
                      borderColor: "var(--border)",
                      color: state === "closed" ? "var(--foreground)" : "var(--muted-foreground)",
                      backgroundColor: state === "current" ? "#fffbeb" : undefined,
                    }}
                    title={
                      state === "closed"
                        ? undefined
                        : state === "current"
                          ? th
                            ? "เดือนนี้ยังไม่จบ ยอดจริงจึงยังไม่ครบเดือน"
                            : "This month has not finished — its actual is a running total, not a result."
                          : th
                            ? "ยังไม่ถึงเดือนนี้"
                            : "This month has not started."
                    }
                  >
                    {tr(MONTH_KEYS[month - 1], lang)}
                    {state === "current" && <span className="ml-0.5 text-[9px]">•</span>}
                  </th>
                );
              })}
              <th
                colSpan={YEAR_SCENARIOS.length}
                className="px-1 py-1.5 font-semibold text-center border-l"
                style={{ borderColor: "var(--border)", color: "var(--foreground)", backgroundColor: "#eef2ff" }}
              >
                {th ? `รวม ${report.year + 543}` : `FY ${report.year}`}
              </th>
            </tr>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {columns.map(({ month, scenario }) => (
                <th
                  key={`${month}-${scenario}`}
                  className="px-1 py-1 text-[10px] font-medium text-center border-l"
                  style={{
                    borderColor: "var(--border)",
                    color:
                      scenario === "actual" || scenario === "estimate"
                        ? "var(--foreground)"
                        : "var(--muted-foreground)",
                    backgroundColor: month === 0 ? "#eef2ff" : undefined,
                    minWidth: CELL_W,
                    width: CELL_W,
                  }}
                  title={month === 0 ? SCENARIO_LABEL_LONG[scenario][lang] : undefined}
                >
                  {SCENARIO_LABEL[scenario][lang]}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visible.map((row) => (
              <Fragment key={row.id}>
                {row.spaceBefore && (
                  <tr>
                    <td
                      colSpan={1 + (months.length + 1) * 3}
                      className="h-2 sticky left-0"
                      style={{ backgroundColor: "var(--card)" }}
                    />
                  </tr>
                )}

                <tr
                  className={row.weight === "detail" ? "" : "border-t"}
                  style={{ borderColor: "var(--border)" }}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-20 text-left px-2 sm:px-3 py-1.5 align-top ${LABEL_COL}`}
                    style={{
                      backgroundColor: rowBackground(row),
                      color: "var(--foreground)",
                      fontWeight: row.weight === "detail" ? 400 : 600,
                    }}
                  >
                    {row.childCount ? (
                      /*
                        The fold sits on the total row because the total is
                        what stays behind. Collapsing a group must never
                        take the number off the screen — only the working
                        that produced it.
                      */
                      <button
                        type="button"
                        onClick={() => toggle(row.id)}
                        aria-expanded={!collapsed.has(row.id)}
                        className="text-left w-full flex items-baseline gap-1"
                        style={{ color: "inherit" }}
                        title={
                          th
                            ? `${collapsed.has(row.id) ? "กาง" : "ย่อ"} ${row.childCount} รายการ`
                            : `${collapsed.has(row.id) ? "Show" : "Hide"} ${row.childCount} line${row.childCount === 1 ? "" : "s"}`
                        }
                      >
                        {/* The filled full-size triangles, not the "small"
                            variants at U+25B8/U+25BE — those render as
                            barely more than a hyphen at this size. */}
                        <span className="text-[10px] w-3 shrink-0 leading-none" style={{ color: "var(--primary)" }}>
                          {collapsed.has(row.id) ? "▶" : "▼"}
                        </span>
                        <span>{row.label[lang]}</span>
                        {collapsed.has(row.id) && (
                          <span className="text-[10px] font-normal" style={{ color: "var(--muted-foreground)" }}>
                            ({row.childCount})
                          </span>
                        )}
                      </button>
                    ) : (
                      <>
                        {/* pl-3 lines a group row up with the label of a
                            foldable one, past its chevron; detail rows sit
                            one step further in again. */}
                        <span className={row.weight === "detail" ? "pl-6 inline-block" : "pl-3 inline-block"}>
                          {row.label[lang]}
                        </span>
                        {row.code && (
                          <span
                            className="hidden sm:inline font-mono ml-1 text-[10px]"
                            style={{ color: "var(--muted-foreground)" }}
                          >
                            {row.code}
                          </span>
                        )}
                      </>
                    )}
                  </th>

                  {columns.map(({ month, scenario }) => {
                    const triple = month === 0 ? row.series.total : row.series.months[month - 1];
                    const value = triple[scenario];
                    // A row takes input when it maps to a cost centre,
                    // which is not the same as being a detail row: a group
                    // with one cost centre is drawn as the group and is
                    // still the thing the plan is keyed against.
                    const editable =
                      editMode &&
                      !disabled &&
                      row.costCenterId !== undefined &&
                      EDITABLE_SCENARIOS.includes(scenario) &&
                      month !== 0;

                    return (
                      <td
                        key={`${month}-${scenario}`}
                        className="px-0.5 py-1 text-center border-l"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor:
                            month === 0 ? "#eef2ff" : row.weight === "detail" ? undefined : rowBackground(row),
                        }}
                      >
                        {editable ? (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={boxValue(row, scenario, month)}
                            onChange={(e) => setCell(row, scenario, month, e.target.value)}
                            placeholder="0"
                            aria-label={`${row.label[lang]} ${tr(MONTH_KEYS[month - 1], lang)} ${SCENARIO_LABEL[scenario][lang]}`}
                            className="w-[58px] h-8 sm:h-6 text-right rounded px-1 border text-[11px] font-mono"
                            style={{
                              backgroundColor: "#eff6ff",
                              borderColor: "var(--border)",
                              color: "var(--foreground)",
                            }}
                          />
                        ) : (
                          <span
                            className="font-mono block text-right pr-0.5"
                            style={{
                              color: cellColour(row, scenario, value, month, report),
                              fontWeight: row.weight === "headline" || scenario === "estimate" ? 600 : 400,
                            }}
                            title={
                              scenario === "actual" && month !== 0 && report.monthStates[month - 1] !== "closed"
                                ? th
                                  ? "เดือนยังไม่จบ — ยอดจริงยังไม่ครบ"
                                  : "Month not closed — this actual is incomplete"
                                : undefined
                            }
                          >
                            {money(value)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {showPercent && row.percentToRevenue && !isEmptyRow(row) && (
                  <tr>
                    <th
                      scope="row"
                      className={`sticky left-0 z-20 text-left px-2 sm:px-3 pb-1.5 font-normal ${LABEL_COL}`}
                      style={{ backgroundColor: rowBackground(row), color: "var(--muted-foreground)" }}
                    >
                      <span className="text-[10px] pl-3">{th ? "% ต่อรายได้" : "% to revenue"}</span>
                    </th>
                    {columns.map(({ month, scenario }) => {
                      const value =
                        month === 0 ? row.series.total[scenario] : row.series.months[month - 1][scenario];
                      const base =
                        month === 0
                          ? statement.revenue.total[scenario]
                          : statement.revenue.months[month - 1][scenario];
                      const ratio = percentOf(value, base);
                      return (
                        <td
                          key={`${month}-${scenario}`}
                          className="px-0.5 pb-1 text-right border-l"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: month === 0 ? "#eef2ff" : rowBackground(row),
                          }}
                        >
                          <span
                            className="font-mono text-[10px] pr-0.5"
                            style={{ color: "var(--muted-foreground)" }}
                          >
                            {ratio === null ? "—" : formatPercent(ratio)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs space-y-1" style={{ color: "var(--muted-foreground)" }}>
        <p>
          {th
            ? `งบ = งบประมาณ · คาด = คาดการณ์ · จริง = ยอดจริง ทุกตัวเลขไม่รวม VAT และปัดเป็นบาทเต็มบนหน้าจอ (ไฟล์ Excel เก็บทศนิยม 2 ตำแหน่ง) ยอดรวมทั้งปีคือผลรวม 12 เดือนเสมอ`
            : `Bud budget · Fcst forecast · Act actual. Every figure is ex-VAT, rounded to whole baht on screen — the Excel file carries satang. The year column is always the sum of the twelve months.`}
        </p>
        {sameEbitda && (
          <p>
            {th
              ? "EBITDA เท่ากับกำไรสุทธิ เพราะยังไม่มีการบันทึกค่าเสื่อมราคา ดอกเบี้ย หรือภาษี — ถูกต้องตามเลข ไม่ใช่ข้อผิดพลาด"
              : "EBITDA equals net profit because nothing is posted to depreciation, interest or tax. That is arithmetic, not a fault — post to those cost centres and the two lines separate."}
          </p>
        )}
      </div>
    </form>
  );
}

/**
 * Applies the pending edits to the cost centres before the statement is
 * rebuilt.
 *
 * Copies rather than mutates: `report.costCenters` comes from the server
 * render and is reused across every keystroke, so writing into it would
 * make the "before" figures unrecoverable after the first character.
 */
function applyEdits(
  centres: readonly PnlCostCenter[],
  edits: Record<string, string>,
  monthStates: readonly MonthState[]
): PnlCostCenter[] {
  if (Object.keys(edits).length === 0) return centres as PnlCostCenter[];

  return centres.map((centre) => {
    const months = centre.series.months.map((triple, index) => {
      const budgetEdit = edits[`budget|${index + 1}|${centre.id}`];
      const forecastEdit = edits[`forecast|${index + 1}|${centre.id}`];
      if (budgetEdit === undefined && forecastEdit === undefined) return triple;

      const budget = budgetEdit === undefined ? triple.budget : typed(budgetEdit);
      const forecast = forecastEdit === undefined ? triple.forecast : typed(forecastEdit);

      return {
        budget,
        forecast,
        actual: triple.actual,
        // The same rule the service applies, so re-forecasting an open
        // month moves the year-end estimate while you type. A closed month
        // keeps its actual whatever is keyed against it.
        estimate:
          monthStates[index] === "closed" ? triple.actual : forecast !== 0 ? forecast : budget,
      } satisfies Triple;
    });
    return { ...centre, series: { months, total: totalOf(months) } };
  });
}

/**
 * A half-typed number is not a number.
 *
 * "-" and "1." are what a box holds mid-keystroke; treating them as NaN
 * would blank every subtotal on the way to a valid figure. They count as
 * zero until they become something, and the action parses the same
 * strings again on the server before anything is written.
 */
function typed(raw: string): number {
  const value = Number(raw.replace(/[,฿\s]/g, ""));
  return Number.isFinite(value) ? value : 0;
}

const WHOLE_BAHT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Zero prints as an em dash: a P&L full of 0.00 is unreadable. */
function money(value: number): string {
  if (value === 0) return "—";
  return WHOLE_BAHT.format(value);
}

/**
 * A line with nothing on it, in any month, on any of the three bases.
 *
 * Its % to revenue is arithmetically 0.0%, and printing that under an
 * empty Depreciation line says "depreciation was nought per cent of
 * revenue" where the truth is "nobody has posted a depreciation schedule".
 * The row itself stays — it is part of the bridge to net profit — but the
 * percentage under it is dropped.
 */
function isEmptyRow(row: StatementRow): boolean {
  return SCENARIOS.every((scenario) => row.series.total[scenario] === 0);
}

function rowBackground(row: StatementRow): string | undefined {
  if (row.weight === "headline") return "#f1f5f9";
  if (row.weight === "subtotal") return "#f8fafc";
  return "var(--card)";
}

function cellColour(
  row: StatementRow,
  scenario: Scenario,
  value: number,
  month: number,
  report: PnlReport
): string {
  // A month with no transactions has no actual — dimming it stops a blank
  // future month reading as a month that made nothing.
  if (scenario === "actual" && month !== 0 && !report.monthsWithActuals[month - 1]) {
    return "var(--muted-foreground)";
  }
  if (row.weight === "headline") return value < 0 ? "#dc2626" : "#0f172a";
  if (value < 0) return "#dc2626";
  return scenario === "actual" ? "var(--foreground)" : "var(--muted-foreground)";
}

function SaveButton({ lang, count, disabled }: { lang: Lang; count: number; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-9 px-3 sm:px-4 rounded-lg text-sm font-semibold text-white whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึก" : "Save"}
      {count > 0 ? ` (${count})` : ""}
    </button>
  );
}
