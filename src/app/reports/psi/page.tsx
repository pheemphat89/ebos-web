import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { PsiGrid } from "@/features/psi/components/PsiGrid";
import { getPsiReport } from "@/features/psi/services/psi.service";
import { STATUS_STYLE } from "@/features/psi/types/psi-status";
import { formatNumber } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" ? single : undefined;
}

export default async function PsiPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  const year = Number(one(params, "year"));
  const back = Number(one(params, "back"));

  const [lang, role, report] = await Promise.all([
    getLang(),
    requireGroup("reports"),
    getPsiReport({
      year: Number.isFinite(year) && year > 2000 ? year : undefined,
      weeksBack: Number.isFinite(back) && back > 0 ? back : undefined,
    }),
  ]);

  const th = lang === "th";

  // Products that need somebody to do something, worst first. The grid
  // shows everything; this says where to start.
  const actionable = report.groups
    .flatMap((group) =>
      group.rows.map((row) => ({ ...row, categoryCode: group.code, unit: row.unitCode }))
    )
    .filter((row) => row.verdict.status !== "ok")
    .sort((a, b) => {
      const rank = { order_now: 0, expire_soon: 1, order_soon: 2, over: 3, ok: 4 };
      return rank[a.verdict.status] - rank[b.verdict.status] || a.verdict.coverWeeks - b.verdict.coverWeeks;
    });

  return (
    <AppShell
      title={tr("psiReport", lang)}
      subtitle={
        th
          ? "ซื้อ–ขาย–คงเหลือ รายสัปดาห์ พร้อมคำแนะนำสั่งซื้อตาม KPI ของแต่ละหมวด"
          : "Purchase, Sale and Inventory by week, with a recommendation against each category's KPI"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={report.readiness} message={report.message} lang={lang} />

      {report.planningMessage && (
        <div
          className="rounded-xl px-4 py-3 text-sm border-l-4"
          style={{ backgroundColor: "#fffbeb", borderColor: "#b45309", color: "#92400e" }}
        >
          <strong className="font-semibold">
            {th ? "อ่านได้ แต่ยังบันทึกแผนไม่ได้" : "Readable, but plans cannot be saved yet"}
          </strong>
          <p className="mt-0.5 text-xs">
            {th
              ? "ตัวเลข P S I ด้านล่างเป็นข้อมูลจริงจากใบสั่งซื้อ การขาย และบัญชีคลัง แต่ตารางเก็บแผนยังไม่มี รัน schema-04-psi.sql ใน Supabase SQL Editor เพื่อบันทึกแผนและตั้งค่า KPI ระหว่างนี้ระบบใช้เกณฑ์ค่าเริ่มต้น"
              : "The P, S and I figures below are real — they come from purchase orders, sales and the stock ledger. The planning tables are missing, so the grid is read-only and running on default thresholds. Run schema-04-psi.sql in the Supabase SQL Editor to save plans and set KPIs."}
          </p>
          <p className="mt-1 text-xs font-mono opacity-80">{report.planningMessage}</p>
        </div>
      )}

      {actionable.length > 0 && (
        <section
          className="rounded-xl border overflow-hidden"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div
            className="px-4 py-3 border-b font-semibold text-sm"
            style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
          >
            {th ? "ต้องดำเนินการ" : "Needs action"}
          </div>
          <div className="divide-y" style={{ borderColor: "var(--border)" }}>
            {actionable.map((row) => (
              <div key={row.productId} className="flex items-center gap-3 px-4 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate" style={{ color: "var(--foreground)" }}>
                    {row.productName}
                  </div>
                  <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                    <span className="font-mono">{row.sku}</span> · {row.categoryCode} ·{" "}
                    {th ? "คงคลัง" : "on hand"} {formatNumber(row.stockOnHand)} {row.unit} ·{" "}
                    {th ? "เฉลี่ย" : "avg"} {formatNumber(row.avgWeeklySale)}/{th ? "สัปดาห์" : "wk"} ·{" "}
                    {Number.isFinite(row.verdict.coverWeeks)
                      ? th
                        ? `เหลือ ${row.verdict.coverWeeks.toFixed(1)} สัปดาห์`
                        : `${row.verdict.coverWeeks.toFixed(1)} weeks of cover`
                      : th
                        ? "ไม่มียอดขาย"
                        : "no sales"}
                    {row.verdict.daysToExpiry !== null && row.verdict.status === "expire_soon" && (
                      <>
                        {" · "}
                        {row.verdict.daysToExpiry < 0
                          ? th
                            ? `หมดอายุแล้ว ${-row.verdict.daysToExpiry} วัน`
                            : `expired ${-row.verdict.daysToExpiry} days ago`
                          : th
                            ? `หมดอายุใน ${row.verdict.daysToExpiry} วัน`
                            : `expires in ${row.verdict.daysToExpiry} days`}
                      </>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: STATUS_STYLE[row.verdict.status].bg,
                      color: STATUS_STYLE[row.verdict.status].color,
                    }}
                  >
                    {STATUS_STYLE[row.verdict.status].label[lang]}
                  </span>
                  {row.verdict.suggestedOrderQty > 0 && (
                    <div
                      className="text-xs mt-0.5 font-mono font-semibold"
                      style={{ color: STATUS_STYLE[row.verdict.status].color }}
                    >
                      {th ? "สั่ง" : "Order"} {formatNumber(row.verdict.suggestedOrderQty)} {row.unit}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <PsiGrid
        lang={lang}
        report={report}
        disabled={report.readiness !== "ok" || !report.planningReady}
        disabledReason={
          report.readiness !== "ok"
            ? readinessReason(report.readiness, lang)
            : report.planningReady
              ? undefined
              : th
                ? "ยังไม่มีตารางเก็บแผน — รัน schema-04-psi.sql ก่อน"
                : "The planning tables do not exist yet — run schema-04-psi.sql first."
        }
      />
    </AppShell>
  );
}
