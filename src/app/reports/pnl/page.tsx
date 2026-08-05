import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { PnlGrid } from "@/features/pnl/components/PnlGrid";
import { getPnlReport } from "@/features/pnl/services/pnl.service";
import { SCENARIOS, SCENARIO_LABEL_LONG } from "@/features/pnl/types/pnl-statement";
import { formatTHB } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  const requested = Number(raw);
  const year =
    Number.isInteger(requested) && requested > 1999 && requested < 2101
      ? requested
      : new Date().getUTCFullYear();

  const [lang, role, report] = await Promise.all([
    getLang(),
    requireGroup("reports"),
    getPnlReport(year),
  ]);

  const th = lang === "th";
  const blocked = report.readiness !== "ok";
  const reason = readinessReason(report.readiness, lang);

  const headline = report.statement.rows.find((row) => row.id === "net_profit");
  const revenue = report.statement.revenue;

  return (
    <AppShell
      title={tr("pnlReport", lang)}
      subtitle={
        th
          ? "งบประมาณ คาดการณ์ และยอดจริง รายเดือน ไม่รวม VAT ทั้งหมด"
          : "Budget, forecast and actual by month — every figure ex-VAT"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={report.readiness} message={report.message} lang={lang} />

      {!blocked && !report.groupingReady && (
        <div
          className="rounded-xl border px-4 py-3 text-xs"
          style={{ backgroundColor: "#fffbeb", borderColor: "#fde68a", color: "#92400e" }}
        >
          {th
            ? "ยังไม่ได้รัน schema-06-pnl.sql — รายงานยังใช้การจัดกลุ่มตามรหัสศูนย์ต้นทุนแบบเริ่มต้น ซึ่งถูกต้องสำหรับศูนย์ต้นทุนที่มีอยู่ แต่ยังเปลี่ยนกลุ่มเองไม่ได้ และยังไม่มีบัญชีค่าเสื่อมราคา ดอกเบี้ย และภาษี ที่แยก EBITDA ออกจากกำไรสุทธิ"
            : "schema-06-pnl.sql has not been run. The statement below is correct — it classifies each cost centre from its code — but the grouping cannot be changed, and the depreciation, interest and tax cost centres that separate EBITDA from net profit do not exist yet."}
        </div>
      )}

      {/* The figures somebody quotes without opening the grid. One card per
          basis, because a P&L headline that picks a single basis silently
          decides which question is being asked. */}
      {!blocked && headline && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {SCENARIOS.map((scenario) => (
            <div
              key={scenario}
              className="rounded-xl border px-4 py-3"
              style={{
                backgroundColor: scenario === "estimate" ? "#eef2ff" : "var(--card)",
                borderColor: scenario === "estimate" ? "var(--primary)" : "var(--border)",
              }}
            >
              <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
                {SCENARIO_LABEL_LONG[scenario][lang]} · {th ? `ปี ${year + 543}` : `FY ${year}`}
              </div>
              <div className="mt-1 text-sm font-semibold font-mono" style={{ color: "var(--foreground)" }}>
                {formatTHB(revenue.total[scenario])}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
                {th ? "รายได้ (ไม่รวม VAT)" : "revenue (ex-VAT)"}
              </div>
              <div
                className="mt-1.5 text-sm font-semibold font-mono"
                style={{ color: headline.series.total[scenario] < 0 ? "#dc2626" : "#059669" }}
              >
                {formatTHB(headline.series.total[scenario])}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
                {th ? "กำไรสุทธิ" : "net profit"}
                {revenue.total[scenario] !== 0 &&
                  ` · ${((headline.series.total[scenario] / revenue.total[scenario]) * 100).toFixed(1)}%`}
              </div>
              {scenario === "actual" && (
                <div className="text-[10px] mt-1" style={{ color: "var(--muted-foreground)" }}>
                  {th ? `ถึง ${report.closedThrough}` : `to ${report.closedThrough} + this month so far`}
                </div>
              )}
              {scenario === "estimate" && (
                <div className="text-[10px] mt-1" style={{ color: "var(--primary)" }}>
                  {th ? "ยอดจริงถึงเดือนที่ปิดแล้ว + คาดการณ์" : "closed months actual + forecast"}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <PnlGrid lang={lang} report={report} disabled={blocked} disabledReason={reason} />
    </AppShell>
  );
}
