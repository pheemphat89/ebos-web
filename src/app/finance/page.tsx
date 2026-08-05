import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { LedgerSummary } from "@/features/ledger/components/LedgerSummary";
import { StatCard } from "@/features/operations/components/StatCard";
import { getFinanceOverview } from "@/features/operations/services/operations.service";
import { formatTHB } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * Finance: the accrual result on top, the cash position underneath.
 *
 * They are separated on purpose. Profit and cash are different questions
 * with different answers, and a business fails from the second one while
 * the first still looks fine. Putting them in one block would invite the
 * reader to treat net profit as money in the bank.
 */
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  const requested = Number(raw);
  const year =
    Number.isInteger(requested) && requested > 1999 && requested < 2101
      ? requested
      : new Date().getUTCFullYear();

  const [lang, role, view] = await Promise.all([
    getLang(),
    requireGroup("operations"),
    getFinanceOverview(year),
  ]);

  const th = lang === "th";
  const margin =
    view.yearToDate.revenue === 0 ? null : view.yearToDate.netProfit / view.yearToDate.revenue;
  const peak = Math.max(...view.months.map((m) => Math.max(m.revenue, m.cost)), 1);

  return (
    <AppShell
      title={tr("finance", lang)}
      subtitle={
        th
          ? `ผลประกอบการสะสมถึง ${view.closedThrough} และสถานะลูกหนี้-เจ้าหนี้ ณ วันนี้`
          : `Results to ${view.closedThrough}, and the receivables and payables as they stand today`
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={view.readiness} message={view.message} lang={lang} />

      <div className="flex flex-wrap items-center gap-1.5">
        {view.years.map((option) => (
          <a
            key={option}
            href={`/finance?year=${option}`}
            className="h-8 px-2.5 rounded-lg border text-xs font-medium flex items-center"
            style={
              option === year
                ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "#fff" }
                : { borderColor: "var(--border)", color: "var(--foreground)" }
            }
          >
            {th ? option + 543 : option}
          </a>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={th ? "รายได้สะสม (ไม่รวม VAT)" : "Revenue, year to date"}
          value={formatTHB(view.yearToDate.revenue)}
          sub={th ? "เดือนที่ปิดแล้ว" : "closed months only"}
          tone="#059669"
        />
        <StatCard
          label={th ? "ต้นทุนขาย + ค่าใช้จ่าย" : "COGS + operating expense"}
          value={formatTHB(view.yearToDate.expenses)}
          sub={th ? `ต้นทุนขาย ${formatTHB(view.yearToDate.cogs)}` : `of which COGS ${formatTHB(view.yearToDate.cogs)}`}
          tone="#d97706"
        />
        <StatCard
          label={th ? "กำไรสุทธิสะสม" : "Net profit, year to date"}
          value={formatTHB(view.yearToDate.netProfit)}
          sub={margin === null ? undefined : `${(margin * 100).toFixed(1)}%`}
          tone={view.yearToDate.netProfit < 0 ? "#dc2626" : "#0284c7"}
        />
        <StatCard
          label={th ? "ประมาณการทั้งปี" : "Full-year estimate"}
          value={formatTHB(view.fullYearEstimate.netProfit)}
          sub={
            th
              ? `รายได้ ${formatTHB(view.fullYearEstimate.revenue)}`
              : `on ${formatTHB(view.fullYearEstimate.revenue)} revenue`
          }
          tone="#4338ca"
        />
      </div>

      <div
        className="rounded-xl border p-4"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <h3 className="font-semibold text-sm mb-3" style={{ color: "var(--foreground)" }}>
          {th ? "รายได้และค่าใช้จ่ายรายเดือน (เกณฑ์คงค้าง)" : "Revenue and cost by month (accrual)"}
        </h3>
        <div className="space-y-2">
          {view.months.map((point, index) => (
            <div key={point.label}>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span style={{ color: point.state === "closed" ? "var(--foreground)" : "var(--muted-foreground)" }}>
                  {tr(MONTH_KEYS[index], lang)}
                  {point.state === "current" && (th ? " · ยังไม่จบ" : " · partial")}
                </span>
                <span className="font-mono" style={{ color: "var(--muted-foreground)" }}>
                  {point.revenue > 0 || point.cost > 0
                    ? `${formatTHB(point.revenue)} − ${formatTHB(point.cost)} = ${formatTHB(point.revenue - point.cost)}`
                    : "—"}
                </span>
              </div>
              <div className="flex gap-0.5">
                <div className="flex-1 h-2.5 rounded-l" style={{ backgroundColor: "var(--muted)" }}>
                  <div
                    className="h-2.5 rounded-l"
                    style={{ width: `${(point.revenue / peak) * 100}%`, backgroundColor: "#059669" }}
                  />
                </div>
                <div className="flex-1 h-2.5 rounded-r" style={{ backgroundColor: "var(--muted)" }}>
                  <div
                    className="h-2.5 rounded-r"
                    style={{ width: `${(point.cost / peak) * 100}%`, backgroundColor: "#d97706" }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] mt-3" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "เขียว = รายได้ · ส้ม = ต้นทุนและค่าใช้จ่าย · บันทึกตามเกณฑ์คงค้าง คือรับรู้เมื่อออกเอกสาร ไม่ใช่เมื่อเงินเข้าออก"
            : "Green is revenue, amber is cost. Accrual basis — recognised when the document is raised, not when the money moves."}
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "สถานะลูกหนี้และเจ้าหนี้ ณ วันนี้" : "Where the cash is, today"}
        </h3>
        <LedgerSummary book={view.ledger} lang={lang} />
      </div>

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ไม่มีกราฟกระแสเงินสดในหน้านี้โดยตั้งใจ — ระบบบันทึกว่าชำระไปเท่าไร แต่ไม่ได้บันทึกว่าชำระวันไหน กราฟกระแสเงินสดที่วาดจากข้อมูลที่ไม่มีคือกราฟที่แต่งขึ้น · ตารางอายุหนี้ด้านบนตอบคำถามเดียวกันด้วยข้อมูลที่มีจริง"
          : "There is deliberately no cash-flow curve here. The ledger records how much has been settled but not when, so any cash line drawn on this page would be invented — and an invented cash-flow chart is the one graph on a finance screen that can lose a company money. The ageing table answers the same question with the data that exists."}
      </p>
    </AppShell>
  );
}
