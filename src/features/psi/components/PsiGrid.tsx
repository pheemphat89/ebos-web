"use client";

import { Fragment, useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { formatNumber } from "@/lib/format";
import { savePsiPlanAction } from "../actions/psi.actions";
import { idlePsiPlanSave } from "../actions/state";
import { rollForward, type ProjectedWeek } from "../types/psi-project";
import { judge, PSI_STATUSES, STATUS_STYLE, type PsiKpi, type PsiStatus } from "../types/psi-status";
import { weekLabel, weekRangeLabel, WEEKS_BACK } from "../types/psi-week";
import { CategoryKpiDialog } from "./CategoryKpiDialog";
import { PoDraftDialog } from "./PoDraftDialog";
import type { PsiCategoryGroup, PsiCell, PsiProductRow, PsiReport } from "../services/psi.service";
import type { Lang } from "@/lib/i18n";

/**
 * The PSI grid.
 *
 * LAID OUT WITH THE MEASURES AS ROWS, NOT COLUMNS. Purchase, Sale,
 * Inventory and Weeks of Stock stack under each product and every week
 * gets ONE column. Side by side it would be four columns a week — 132 of
 * them across 33 weeks, roughly 5,800 pixels, so a planner comparing this
 * week with next month would be scrolling for a screen and a half. Down
 * the page it is 33 columns and the whole horizon nearly fits at once.
 * Rows are also the cheaper direction to grow: adding a fifth measure
 * costs one row per product, not 33 more columns.
 *
 * Past weeks are read-only because their figures are transactions, not
 * opinions. Only the current week and the ones after it take input, and
 * what the input holds is the PLAN component: a cell showing 60 where a
 * purchase order already covers 40 accepts 20, and says so in its
 * tooltip. Letting the box hold the total would mean typing over a
 * supplier's commitment with a guess.
 *
 * I and WOS are recomputed in the browser as you type. A planner keying a
 * purchase is asking one question — "does that fix the stockout?" — and a
 * projection that only answers after a round trip makes them save numbers
 * to find out.
 */

/**
 * Column widths. Narrower on a phone, where the two frozen columns would
 * otherwise eat half the screen and leave room for barely two weeks.
 * Tailwind classes rather than inline styles so the breakpoint can differ
 * — and the sticky `left` offset of the measure column MUST equal the
 * width of the product column at every breakpoint, or the two frozen
 * columns overlap.
 */
const PRODUCT_COL = "w-[124px] min-w-[124px] sm:w-[190px] sm:min-w-[190px]";
const MEASURE_COL = "w-[38px] min-w-[38px] sm:w-[46px] sm:min-w-[46px]";
const MEASURE_LEFT = "left-[124px] sm:left-[190px]";
const HEAD_COL = "min-w-[162px] sm:min-w-[236px]";
const WEEK_W = 58;

export function PsiGrid({
  lang,
  report,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  report: PsiReport;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const router = useRouter();
  const params = useSearchParams();
  const [state, formAction] = useActionState(savePsiPlanAction, idlePsiPlanSave);

  const [editMode, setEditMode] = useState(false);
  const [edits, setEdits] = useState<Record<string, { p: string; s: string }>>({});
  const [kpiFor, setKpiFor] = useState<PsiCategoryGroup | null>(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  /**
   * A successful save clears the pending edits: the server has them, the
   * page has revalidated, and keeping them would paint the old typing on
   * top of the new figures as though nothing had been saved.
   *
   * Adjusted during render rather than in an effect. This is state derived
   * from a prop-like value — the action result — and React re-runs the
   * render before touching the DOM, so nobody sees the intermediate pass.
   */
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setEdits({});
      setEditMode(false);
      setDraftOpen(state.draft.length > 0);
    }
  }

  const go = (next: Record<string, string>) => {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) query.set(key, value);
    router.push(`/reports/psi?${query.toString()}`);
  };

  /**
   * Brings the current week into view.
   *
   * The window is 33 columns wide and this week sits in the middle of it,
   * so the default scroll position opens on four months ago — the one
   * stretch of the grid nobody can act on. On a phone that is six swipes
   * before the first useful column.
   *
   * Measured from the DOM rather than computed as index x width, because
   * the frozen columns change width at the breakpoint and any arithmetic
   * here would have to be kept in step with the CSS above.
   */
  const jumpToNow = useCallback(() => {
    const box = scroller.current;
    const cell = box?.querySelector<HTMLElement>("[data-current-week]");
    if (!box || !cell) return;
    const frozen = box.querySelector("thead th")?.getBoundingClientRect().width ?? 0;
    // A little history is useful context where there is room for it; on a
    // phone every pixel goes to the weeks that can still be changed.
    const lead = box.clientWidth > 700 ? 4 * WEEK_W : 0;
    const delta = cell.getBoundingClientRect().left - box.getBoundingClientRect().left;
    box.scrollLeft += delta - frozen - lead - 8;
  }, []);

  // Runs on mount and whenever the window moves (year change, more
  // history). Not a setState — this synchronises an external thing, the
  // scroll position of a DOM node, which is what effects are for.
  const windowStart = report.weeks[0]?.start;
  useEffect(() => {
    jumpToNow();
  }, [jumpToNow, windowStart]);

  const keyOf = (row: PsiProductRow, cell: PsiCell) => `${row.productId}|${cell.weekStart}`;

  /** What the P box holds: the planned component, blank when unplanned. */
  const planPurchase = (row: PsiProductRow, cell: PsiCell): string => {
    const edit = edits[keyOf(row, cell)];
    if (edit) return edit.p;
    return cell.plan && cell.plan.purchase > 0 ? String(cell.plan.purchase) : "";
  };

  const planSale = (row: PsiProductRow, cell: PsiCell): string => {
    const edit = edits[keyOf(row, cell)];
    if (edit) return edit.s;
    return cell.plan && cell.plan.sale > 0 ? String(cell.plan.sale) : "";
  };

  const setCell = (row: PsiProductRow, cell: PsiCell, patch: { p?: string; s?: string }) => {
    const key = keyOf(row, cell);
    setEdits((prev) => ({
      ...prev,
      [key]: {
        p: patch.p ?? prev[key]?.p ?? planPurchase(row, cell),
        s: patch.s ?? prev[key]?.s ?? planSale(row, cell),
      },
    }));
  };

  /**
   * Rolls the inventory forward with whatever is currently in the boxes.
   *
   * Calls the SAME function the server used to render these figures, so
   * the projection a planner acts on and the projection that gets saved
   * cannot drift apart. Only the inputs differ: the plan comes from the
   * keyboard here and from the database there.
   */
  const project = (row: PsiProductRow): ProjectedWeek[] =>
    rollForward(
      row.openingStock,
      row.cells.map((cell) => ({
        isActual: cell.isActual,
        actualClosing: cell.closing,
        actualPurchase: cell.purchase,
        actualSale: cell.sale,
        basePurchase: cell.basePurchase,
        baseSale: cell.baseSale,
        // A plan already turned into a PO is counted in basePurchase; the
        // box is disabled for exactly that reason.
        plannedPurchase: cell.plan?.convertedToPo ? 0 : Number(planPurchase(row, cell)) || 0,
        plannedSale: Number(planSale(row, cell)) || 0,
      }))
    );

  const touched = Object.keys(edits);
  const weeks = report.weeks;
  const columnCount = 2 + weeks.length;
  const hasCurrentWeek = weeks.some((w) => w.isCurrent);

  return (
    <>
      <form action={formAction} className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {PSI_STATUSES.map((status) => (
            <span
              key={status}
              className="text-xs px-2.5 py-1 rounded-full font-semibold"
              style={{ backgroundColor: STATUS_STYLE[status].bg, color: STATUS_STYLE[status].color }}
            >
              {STATUS_STYLE[status].label[lang]} · {report.summary[status]}
            </span>
          ))}
        </div>

        {/*
          One control bar: period on the left, Edit and Save on the right.
          Sticky, because the grid is forty rows deep in edit mode and a
          Save button that scrolls away is a Save button people forget to
          press. The negative margin lets the bar cover the page padding,
          so rows do not show through beside it as they pass underneath.
        */}
        {/*
          The negative `top` is not a nudge. A sticky offset of 0 lands the
          bar below the scroll container's padding, which on this shell is
          16px (24 on desktop) — and rows then slide through that gap above
          the bar as you scroll, which reads as a rendering fault. Pulling
          the offset up by exactly that padding parks the bar flush against
          the top of the visible area, so nothing passes behind it.
          These two values track `main`'s p-4 / lg:p-6 in AppShell.
        */}
        <div
          className="sticky -top-4 lg:-top-6 z-40 -mx-4 px-4 py-2 border-b lg:-mx-6 lg:px-6"
          style={{ backgroundColor: "var(--color-canvas)", borderColor: "var(--border)" }}
        >
          {/* gap-1.5 rather than gap-2 below sm: five controls in 343px of
              usable phone width is a 9-pixel problem, and losing the row
              to a wrap costs far more than two pixels of breathing room. */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <select
              aria-label={th ? "ปี" : "Year"}
              value={report.year}
              // Changing year re-centres the window, so the extra history
              // someone loaded for last year is dropped rather than
              // carried into a year it was never asked for.
              onChange={(e) => go({ year: e.target.value, back: String(WEEKS_BACK) })}
              className="h-9 px-2 rounded-lg border text-sm"
              style={{
                backgroundColor: "var(--muted)",
                borderColor: "var(--border)",
                color: "var(--foreground)",
              }}
            >
              {report.years.map((y) => (
                <option key={y} value={y}>
                  {th ? y + 543 : y}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => go({ back: String(report.weeksBack + WEEKS_BACK) })}
              className="h-9 px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap"
              style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
            >
              <span className="sm:hidden">◀ {WEEKS_BACK}w</span>
              <span className="hidden sm:inline">
                {th ? `◀ ย้อนอีก ${WEEKS_BACK} สัปดาห์` : `◀ ${WEEKS_BACK} weeks earlier`}
              </span>
            </button>

            {report.weeksBack > WEEKS_BACK && (
              <button
                type="button"
                onClick={() => go({ back: String(WEEKS_BACK) })}
                className="h-9 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap"
                style={{ color: "var(--primary)" }}
              >
                {th ? "33 สัปดาห์" : "33 weeks"}
              </button>
            )}

            {hasCurrentWeek && (
              <button
                type="button"
                onClick={jumpToNow}
                className="h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap"
                style={{ borderColor: "var(--border)", color: "var(--primary)" }}
              >
                <span className="sm:hidden">{th ? "นี้" : "Now"}</span>
                <span className="hidden sm:inline">{th ? "สัปดาห์นี้" : "This week"}</span>
              </button>
            )}

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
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

          {(editMode || touched.length > 0 || disabledReason) && (
            <p className="text-xs mt-1.5" style={{ color: touched.length > 0 ? "#b45309" : "var(--muted-foreground)" }}>
              {disabledReason ??
                (touched.length > 0
                  ? th
                    ? `แก้ไขแล้ว ${touched.length} สัปดาห์ ยังไม่ได้บันทึก`
                    : `${touched.length} week${touched.length === 1 ? "" : "s"} changed, not saved yet`
                  : th
                    ? "แก้ได้เฉพาะแถว P และ S ของสัปดาห์ปัจจุบันและอนาคต ช่อง P คือจำนวนที่วางแผน ไม่รวม PO ที่มีอยู่แล้ว"
                    : "The P and S rows, this week onward. The P box is the planned quantity, on top of any existing PO.")}
            </p>
          )}
        </div>

        {state.error && (
          <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
            {state.error}
          </p>
        )}
        {state.ok && (
          <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
            {th
              ? `บันทึก ${state.saved} สัปดาห์ ลบ ${state.cleared} สัปดาห์`
              : `Saved ${state.saved} planned week${state.saved === 1 ? "" : "s"}${state.cleared > 0 ? `, cleared ${state.cleared}` : ""}.`}
            {state.draft.length > 0 && !draftOpen && (
              <button type="button" onClick={() => setDraftOpen(true)} className="ml-2 underline font-semibold">
                {th ? "เปิดร่างใบสั่งซื้อ" : "Open the PO Draft"}
              </button>
            )}
          </p>
        )}

        {/* Only touched cells are submitted. Posting the whole grid would
            rewrite every plan row on every save, including the ones a
            colleague changed while this page was open. */}
        {touched.map((key) => (
          <Fragment key={key}>
            <input type="hidden" name="cell_key" value={key} />
            <input type="hidden" name="cell_purchase" value={edits[key].p || "0"} />
            <input type="hidden" name="cell_sale" value={edits[key].s || "0"} />
          </Fragment>
        ))}

        <div
          ref={scroller}
          className="rounded-xl border overflow-x-auto overscroll-x-contain"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <table className="text-xs border-collapse">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                <th
                  colSpan={2}
                  className={`sticky left-0 z-30 text-left px-2 sm:px-3 py-2 font-semibold ${HEAD_COL}`}
                  style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
                >
                  {th ? "สินค้า" : "Product"}
                </th>
                {weeks.map((week) => (
                  <th
                    key={week.start}
                    data-current-week={week.isCurrent ? "" : undefined}
                    className="px-1 py-1.5 font-semibold text-center border-l leading-tight"
                    style={{
                      borderColor: "var(--border)",
                      color: week.isCurrent ? "var(--primary)" : "var(--muted-foreground)",
                      backgroundColor: week.isCurrent ? "#dbeafe" : undefined,
                      minWidth: WEEK_W,
                      width: WEEK_W,
                    }}
                    title={weekLabel(week, lang)}
                  >
                    <div className="whitespace-nowrap text-[10px]">{weekRangeLabel(week, lang)}</div>
                    <div className="text-[9px] font-normal opacity-70">
                      W{week.weekNo}
                      {week.isCurrent ? (th ? " · นี้" : " · now") : ""}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            {report.groups.map((group) => (
              <tbody key={group.categoryId || group.code}>
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-2 sm:px-3 py-2 border-t border-b"
                    style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)" }}
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sticky left-0 w-fit max-w-[92vw]">
                      <span className="font-semibold" style={{ color: "var(--foreground)" }}>
                        {group.code} — {th ? group.nameTh : group.nameEn}
                      </span>
                      <span className="hidden sm:inline" style={{ color: "var(--muted-foreground)" }}>
                        {th
                          ? `KPI (WOS): สั่งด่วน <${group.kpi.minCoverWeeks} · ควรสั่ง <${group.kpi.targetCoverWeeks} · เกิน >${group.kpi.overCoverWeeks} · หมดอายุใน ${group.kpi.expAlertDays} วัน`
                          : `KPI (WOS): Order Now <${group.kpi.minCoverWeeks} · Order Soon <${group.kpi.targetCoverWeeks} · Over >${group.kpi.overCoverWeeks} · EXP within ${group.kpi.expAlertDays} days`}
                      </span>
                      {group.kpiIsDefault && (
                        <span className="hidden sm:inline" style={{ color: "var(--muted-foreground)" }}>
                          {th ? "(ค่าเริ่มต้น)" : "(defaults)"}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setKpiFor(group)}
                        disabled={disabled}
                        title={disabledReason}
                        className="font-medium underline disabled:no-underline disabled:cursor-not-allowed"
                        style={{ color: disabled ? "var(--muted-foreground)" : "var(--primary)" }}
                      >
                        {th ? "ตั้งค่า KPI" : "Set KPI"}
                      </button>
                    </div>
                  </td>
                </tr>

                {group.rows.map((row) => (
                  <ProductBlock
                    key={row.productId}
                    lang={lang}
                    row={row}
                    kpi={group.kpi}
                    weeks={weeks}
                    today={report.today}
                    projected={project(row)}
                    editMode={Boolean(editMode && !disabled)}
                    planPurchase={planPurchase}
                    planSale={planSale}
                    setCell={setCell}
                  />
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? `P ซื้อ · S ขาย · I คงเหลือ · WOS จำนวนสัปดาห์ที่สต็อกอยู่ได้ (คงเหลือ ÷ ยอดขายเฉลี่ยต่อสัปดาห์) — ${report.weeksBack} สัปดาห์ย้อนหลัง สัปดาห์ปัจจุบัน และ 16 สัปดาห์ข้างหน้า สัปดาห์ที่ผ่านมาเป็นตัวเลขจริง ที่เหลือเป็นการคาดการณ์ (ตัวเอียง) I = คงเหลือสัปดาห์ก่อน + P − S`
            : `P purchase · S sale · I inventory · WOS weeks of stock (closing ÷ average weekly sale) — ${report.weeksBack} weeks back, this week, 16 forward. Past weeks are actuals; the rest is projection (italic). I = previous closing + P − S.`}
        </p>
      </form>

      {/* Both dialogs are siblings of the form, never children: a form
          inside a form is invalid HTML and the inner one is discarded. */}
      {kpiFor && <CategoryKpiDialog lang={lang} group={kpiFor} onClose={() => setKpiFor(null)} />}

      {draftOpen && state.draft.length > 0 && (
        <PoDraftDialog lang={lang} lines={state.draft} onClose={() => setDraftOpen(false)} />
      )}
    </>
  );
}

/**
 * One product: four stacked rows sharing a single product cell.
 *
 * Pulled out because it is the only part that repeats per product, and
 * because a rowSpan straddling four <tr> elements is easier to keep
 * correct when the four are written together in one place.
 */
function ProductBlock({
  lang,
  row,
  kpi,
  weeks,
  today,
  projected,
  editMode,
  planPurchase,
  planSale,
  setCell,
}: {
  lang: Lang;
  row: PsiProductRow;
  kpi: PsiKpi;
  weeks: PsiReport["weeks"];
  today: string;
  projected: ProjectedWeek[];
  editMode: boolean;
  planPurchase: (row: PsiProductRow, cell: PsiCell) => string;
  planSale: (row: PsiProductRow, cell: PsiCell) => string;
  setCell: (row: PsiProductRow, cell: PsiCell, patch: { p?: string; s?: string }) => void;
}) {
  const th = lang === "th";
  const badge = STATUS_STYLE[row.verdict.status];

  // Judged here rather than on the server: the closing balance changes
  // under the planner's fingers, and a status computed before they typed
  // would be describing a number no longer on screen.
  const statuses: PsiStatus[] = projected.map(
    (view) =>
      judge({ stock: view.closing, avgWeeklySale: row.avgWeeklySale, exp: row.exp, today, kpi }).status
  );

  /**
   * Weeks of stock, on the same divisor the KPI bands use.
   *
   * Deliberately not "how far does this stock go against the weeks that
   * follow", which would read better in isolation but would disagree with
   * the colour of the cell beside it — and a number that contradicts its
   * own traffic light is worse than a slightly blunter number.
   */
  const wosOf = (closing: number): number | null =>
    row.avgWeeklySale > 0 ? Math.round((closing / row.avgWeeklySale) * 10) / 10 : null;

  const measureCell = (label: string, hint: string) => (
    <td
      className={`sticky ${MEASURE_LEFT} ${MEASURE_COL} z-10 px-1 sm:px-2 py-1 font-semibold text-[10px]`}
      style={{ backgroundColor: "var(--card)" }}
      title={hint}
    >
      {label}
    </td>
  );

  /** Inputs are taller on touch screens, where 24px is not a target. */
  const inputClass =
    "w-[48px] h-8 sm:h-6 text-center rounded px-0.5 border text-[11px] disabled:opacity-60";

  return (
    <>
      <tr className="border-t-2" style={{ borderColor: "var(--border)" }}>
        <th
          scope="rowgroup"
          rowSpan={4}
          className={`sticky left-0 z-20 text-left px-2 sm:px-3 py-2 font-normal align-top border-t-2 ${PRODUCT_COL}`}
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="font-medium leading-tight break-words" style={{ color: "var(--foreground)" }}>
            {row.productName}
          </div>
          <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
            {row.sku}
          </div>
          <span
            className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded-full font-semibold whitespace-nowrap"
            style={{ backgroundColor: badge.bg, color: badge.color }}
            title={
              row.verdict.suggestedOrderQty > 0
                ? th
                  ? `แนะนำสั่ง ${row.verdict.suggestedOrderQty} ${row.unitCode}`
                  : `Suggested order: ${row.verdict.suggestedOrderQty} ${row.unitCode}`
                : undefined
            }
          >
            {badge.label[lang]}
          </span>
          {/* Secondary detail. Dropped on a phone, where the column is
              124px wide and the name and status have to win. */}
          <div className="hidden sm:block text-[10px] mt-1" style={{ color: "var(--muted-foreground)" }}>
            {row.unitCode} · {th ? "คงคลัง" : "on hand"} {formatNumber(row.stockOnHand)} ·{" "}
            {th ? "เฉลี่ย" : "avg"} {formatNumber(row.avgWeeklySale)}/{th ? "สัปดาห์" : "wk"}
            {row.exp ? ` · EXP ${row.exp}` : ""}
          </div>
        </th>

        {measureCell("P", th ? "ซื้อ / รับเข้า" : "Purchase / goods in")}
        {row.cells.map((cell, index) => {
          const week = weeks[index];
          const editable = editMode && !cell.isActual;
          return (
            <td
              key={cell.weekStart}
              className="px-0.5 py-1 text-center border-l"
              style={{ borderColor: "var(--border)", backgroundColor: week.isCurrent ? "#f0f7ff" : undefined }}
            >
              {editable ? (
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={planPurchase(row, cell)}
                  onChange={(e) => setCell(row, cell, { p: e.target.value })}
                  placeholder={cell.basePurchase > 0 ? String(cell.basePurchase) : "0"}
                  aria-label={`${row.sku} ${cell.weekStart} ${th ? "ซื้อ" : "purchase"}`}
                  title={purchaseHint(cell, lang)}
                  disabled={cell.plan?.convertedToPo}
                  className={inputClass}
                  style={{ backgroundColor: "#eff6ff", borderColor: "var(--border)", color: "#0284c7" }}
                />
              ) : (
                <span
                  className="font-mono"
                  style={{ color: projected[index].purchase > 0 ? "#0284c7" : "var(--muted-foreground)" }}
                  title={purchaseHint(cell, lang)}
                >
                  {projected[index].purchase > 0 ? formatNumber(projected[index].purchase) : "—"}
                  {cell.poNos.length > 0 && <sup className="text-[8px] ml-0.5">PO</sup>}
                </span>
              )}
            </td>
          );
        })}
      </tr>

      <tr>
        {measureCell("S", th ? "ขาย" : "Sale")}
        {row.cells.map((cell, index) => {
          const week = weeks[index];
          const editable = editMode && !cell.isActual;
          return (
            <td
              key={cell.weekStart}
              className="px-0.5 py-1 text-center border-l"
              style={{ borderColor: "var(--border)", backgroundColor: week.isCurrent ? "#f0f7ff" : undefined }}
            >
              {editable ? (
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={planSale(row, cell)}
                  onChange={(e) => setCell(row, cell, { s: e.target.value })}
                  placeholder={String(cell.baseSale || 0)}
                  aria-label={`${row.sku} ${cell.weekStart} ${th ? "ขาย" : "sale"}`}
                  title={
                    th
                      ? `เว้นว่างเพื่อใช้ค่าเฉลี่ย 8 สัปดาห์ (${formatNumber(cell.baseSale)})`
                      : `Leave blank to use the 8-week average (${formatNumber(cell.baseSale)})`
                  }
                  className={inputClass}
                  style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
                />
              ) : (
                <span
                  className="font-mono"
                  style={{
                    color: projected[index].sale > 0 ? "var(--foreground)" : "var(--muted-foreground)",
                    // A forecast is not a fact. Italics are the cheapest
                    // honest marker at this column width.
                    fontStyle: cell.isActual ? "normal" : "italic",
                  }}
                >
                  {projected[index].sale > 0 ? formatNumber(projected[index].sale) : "—"}
                </span>
              )}
            </td>
          );
        })}
      </tr>

      <tr>
        {measureCell("I", th ? "คงเหลือปลายสัปดาห์" : "Inventory, end of week")}
        {row.cells.map((cell, index) => {
          const week = weeks[index];
          const view = projected[index];
          const status = statuses[index];
          const alarming = view.closing < 0 || status === "order_now" || status === "expire_soon";
          return (
            <td
              key={cell.weekStart}
              className="px-0.5 py-1 text-center font-mono font-semibold border-l"
              style={{
                borderColor: "var(--border)",
                backgroundColor: alarming ? STATUS_STYLE[status].bg : week.isCurrent ? "#f0f7ff" : undefined,
                color: alarming
                  ? STATUS_STYLE[status].color
                  : cell.isActual
                    ? "var(--foreground)"
                    : "var(--muted-foreground)",
              }}
              title={`${weekLabel(week, lang)} · ${STATUS_STYLE[status].label[lang]}`}
            >
              {formatNumber(view.closing)}
            </td>
          );
        })}
      </tr>

      <tr>
        {measureCell("WOS", th ? "สต็อกอยู่ได้กี่สัปดาห์" : "Weeks of stock")}
        {row.cells.map((cell, index) => {
          const week = weeks[index];
          const wos = wosOf(projected[index].closing);
          const status = statuses[index];
          return (
            <td
              key={cell.weekStart}
              className="px-0.5 py-1 text-center font-mono border-l text-[11px]"
              style={{
                borderColor: "var(--border)",
                backgroundColor: week.isCurrent ? "#f0f7ff" : undefined,
                color: STATUS_STYLE[status].color,
              }}
              title={
                wos === null
                  ? th
                    ? "ไม่มียอดขายใน 8 สัปดาห์ที่ผ่านมา จึงคำนวณไม่ได้"
                    : "No sales in the last 8 weeks, so there is nothing to divide by"
                  : STATUS_STYLE[status].label[lang]
              }
            >
              {wos === null ? "∞" : wos.toFixed(1)}
            </td>
          );
        })}
      </tr>
    </>
  );
}

function purchaseHint(cell: PsiCell, lang: Lang): string | undefined {
  const th = lang === "th";
  if (cell.isActual) {
    return th ? "รับเข้าจริงตามบัญชีคลัง" : "Actually received, from the stock ledger";
  }
  const parts: string[] = [];
  if (cell.poNos.length > 0) {
    parts.push(
      th
        ? `รอรับจาก ${cell.poNos.join(", ")}: ${formatNumber(cell.poQuantity)}`
        : `Outstanding on ${cell.poNos.join(", ")}: ${formatNumber(cell.poQuantity)}`
    );
  }
  if (cell.plan?.convertedToPo) {
    parts.push(th ? "แผนนี้ออกใบสั่งซื้อแล้ว" : "This plan has already been turned into a PO.");
  } else if (cell.plan && cell.plan.purchase > 0) {
    parts.push(th ? `วางแผนไว้ ${formatNumber(cell.plan.purchase)}` : `Planned: ${formatNumber(cell.plan.purchase)}`);
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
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
