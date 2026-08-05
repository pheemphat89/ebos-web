"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPercent, formatTHB } from "@/lib/format";
import { higherIsBetter, toDate, type Statement, type StatementRow } from "../types/pnl-statement";
import type { PnlReport } from "../services/pnl.service";
import type { Lang } from "@/lib/i18n";

/**
 * Budget against reality.
 *
 * TWO BLOCKS, and the split is the whole point.
 *
 *   YEAR TO DATE compares the closed months against the plan FOR THOSE
 *   SAME MONTHS. Setting a seven-month actual beside a twelve-month budget
 *   is the commonest way a planning report gets misread, so the option is
 *   simply not offered.
 *
 *   FULL YEAR compares the budget against the estimate — actual where the
 *   month has closed, forecast where it has not — which is the only column
 *   that answers "will we make the number".
 *
 * Variance is signed so that GOOD IS ALWAYS POSITIVE. Revenue over budget
 * and marketing under budget are both favourable and both green; the
 * arithmetic differs by a minus sign that the reader should never have to
 * apply in their head.
 */
export function VarianceTable({
  lang,
  report,
  statement,
}: {
  lang: Lang;
  report: PnlReport;
  statement: Statement;
}) {
  const th = lang === "th";
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const foldable = statement.rows.filter((row) => row.childCount);
  const allFolded = foldable.length > 0 && foldable.every((row) => collapsed.has(row.id));
  const visible = statement.rows.filter((row) => !row.parent || !collapsed.has(row.parent));

  const closedCount = report.monthStates.filter((state) => state === "closed").length;

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const goYear = (year: number) => router.push(`/planning/budget?year=${year}`);

  return (
    <div className="space-y-3">
      <div
        className="sticky -top-4 lg:-top-6 z-40 -mx-4 px-4 py-2 border-b lg:-mx-6 lg:px-6 flex flex-wrap items-center gap-1.5 sm:gap-2"
        style={{ backgroundColor: "var(--color-canvas)", borderColor: "var(--border)" }}
      >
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
          style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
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

        {foldable.length > 0 && (
          <button
            type="button"
            onClick={() => setCollapsed(allFolded ? new Set() : new Set(foldable.map((r) => r.id)))}
            className="h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap"
            style={{ borderColor: "var(--border)", color: "var(--primary)" }}
          >
            {allFolded ? (th ? "▼ กางทั้งหมด" : "▼ Expand all") : th ? "▶ ย่อทั้งหมด" : "▶ Collapse all"}
          </button>
        )}

        <a
          href={`/reports/pnl?year=${report.year}`}
          className="h-9 px-3 rounded-lg text-sm font-semibold text-white flex items-center whitespace-nowrap ml-auto"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {th ? "แก้ไขแผน" : "Edit the plan"}
        </a>
      </div>

      <div
        className="rounded-xl border overflow-x-auto"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <table className="text-xs border-collapse min-w-[860px] w-full">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              <th
                rowSpan={2}
                className="sticky left-0 z-30 text-left px-2 sm:px-3 py-2 font-semibold align-bottom w-[150px] min-w-[150px] sm:w-[240px] sm:min-w-[240px]"
                style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
              >
                {th ? "รายการ" : "Line item"}
              </th>
              <th
                colSpan={4}
                className="px-2 py-1.5 font-semibold text-center border-l"
                style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
              >
                {th ? `สะสมถึงเดือนที่ปิดแล้ว (${closedCount} เดือน)` : `Year to date · ${closedCount} closed month${closedCount === 1 ? "" : "s"}`}
              </th>
              <th
                colSpan={4}
                className="px-2 py-1.5 font-semibold text-center border-l"
                style={{ borderColor: "var(--border)", color: "var(--foreground)", backgroundColor: "#eef2ff" }}
              >
                {th ? `ทั้งปี ${report.year + 543}` : `Full year ${report.year}`}
              </th>
            </tr>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {[
                { label: th ? "งบ" : "Budget", fy: false },
                { label: th ? "จริง" : "Actual", fy: false },
                { label: th ? "ต่าง" : "Var", fy: false },
                { label: "%", fy: false },
                { label: th ? "งบ" : "Budget", fy: true },
                { label: th ? "คาด" : "Forecast", fy: true },
                { label: th ? "ประมาณ" : "Estimate", fy: true },
                { label: th ? "ต่างจากงบ" : "vs Budget", fy: true },
              ].map((head, index) => (
                <th
                  key={index}
                  className="px-2 py-1 text-[10px] font-medium text-right border-l whitespace-nowrap"
                  style={{
                    borderColor: "var(--border)",
                    color: "var(--muted-foreground)",
                    backgroundColor: head.fy ? "#eef2ff" : undefined,
                    minWidth: 84,
                  }}
                >
                  {head.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visible.map((row) => {
              const ytd = toDate(row.series, report.monthStates);
              const good = higherIsBetter(row);

              // Signed so favourable is positive whichever direction the
              // line runs, then formatted once. Nobody should have to
              // remember that a negative marketing variance is good news.
              const ytdVariance = good ? ytd.actual - ytd.budget : ytd.budget - ytd.actual;
              const ytdPercent = ytd.budget === 0 ? null : ytdVariance / Math.abs(ytd.budget);

              const fy = row.series.total;
              const fyVariance = good ? fy.estimate - fy.budget : fy.budget - fy.estimate;

              return (
                <Fragment key={row.id}>
                  {row.spaceBefore && (
                    <tr>
                      <td colSpan={9} className="h-2 sticky left-0" style={{ backgroundColor: "var(--card)" }} />
                    </tr>
                  )}
                  <tr
                    className={row.weight === "detail" ? "" : "border-t"}
                    style={{ borderColor: "var(--border)" }}
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-20 text-left px-2 sm:px-3 py-1.5 align-top w-[150px] min-w-[150px] sm:w-[240px] sm:min-w-[240px]"
                      style={{
                        backgroundColor: background(row),
                        color: "var(--foreground)",
                        fontWeight: row.weight === "detail" ? 400 : 600,
                      }}
                    >
                      {row.childCount ? (
                        <button
                          type="button"
                          onClick={() => toggle(row.id)}
                          aria-expanded={!collapsed.has(row.id)}
                          className="text-left w-full flex items-baseline gap-1"
                        >
                          <span className="text-[10px] w-3 shrink-0 leading-none" style={{ color: "var(--primary)" }}>
                            {collapsed.has(row.id) ? "▶" : "▼"}
                          </span>
                          <span>{row.label[lang]}</span>
                        </button>
                      ) : (
                        <span className={row.weight === "detail" ? "pl-6 inline-block" : "pl-3 inline-block"}>
                          {row.label[lang]}
                        </span>
                      )}
                    </th>

                    <Money value={ytd.budget} row={row} />
                    <Money value={ytd.actual} row={row} strong />
                    <Money value={ytdVariance} row={row} signed />
                    <td
                      className="px-2 py-1.5 text-right font-mono border-l"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: background(row),
                        color: ytdPercent === null ? "var(--muted-foreground)" : varianceColour(ytdPercent),
                      }}
                    >
                      {ytdPercent === null ? "—" : formatPercent(ytdPercent)}
                    </td>

                    <Money value={fy.budget} row={row} fy />
                    <Money value={fy.forecast} row={row} fy />
                    <Money value={fy.estimate} row={row} fy strong />
                    <Money value={fyVariance} row={row} fy signed />
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? `ยอดจริงนับถึง ${report.closedThrough} ซึ่งเป็นวันสิ้นเดือนที่ปิดแล้วล่าสุด · ช่อง "ต่าง" เป็นบวกเสมอเมื่อผลดีกว่าแผน ทั้งฝั่งรายได้และค่าใช้จ่าย · "ประมาณ" คือยอดจริงของเดือนที่ปิดแล้ว บวกคาดการณ์ของเดือนที่เหลือ · แก้ไขงบและคาดการณ์ได้ที่รายงาน P&L ซึ่งใช้ข้อมูลชุดเดียวกัน`
          : `Actuals run to ${report.closedThrough}, the last day of the last closed month. A positive variance is always the favourable one, on income and cost alike. Estimate is actual for closed months plus forecast for the rest. Budget and forecast are keyed on the P&L report, which reads the same data — there is one plan, not two.`}
      </p>
    </div>
  );
}

function Money({
  value,
  row,
  fy,
  signed,
  strong,
}: {
  value: number;
  row: StatementRow;
  fy?: boolean;
  signed?: boolean;
  strong?: boolean;
}) {
  const colour = signed
    ? value === 0
      ? "var(--muted-foreground)"
      : value > 0
        ? "#15803d"
        : "#b91c1c"
    : value === 0
      ? "var(--muted-foreground)"
      : "var(--foreground)";

  return (
    <td
      className="px-2 py-1.5 text-right font-mono border-l whitespace-nowrap"
      style={{
        borderColor: "var(--border)",
        backgroundColor: fy ? "#eef2ff" : background(row),
        color: colour,
        fontWeight: strong || row.weight === "headline" ? 600 : 400,
      }}
    >
      {value === 0 ? "—" : `${signed && value > 0 ? "+" : ""}${formatTHB(value)}`}
    </td>
  );
}

function varianceColour(ratio: number): string {
  if (ratio > 0.005) return "#15803d";
  if (ratio < -0.005) return "#b91c1c";
  return "var(--muted-foreground)";
}

function background(row: StatementRow): string | undefined {
  if (row.weight === "headline") return "#f1f5f9";
  if (row.weight === "subtotal") return "#f8fafc";
  return "var(--card)";
}
