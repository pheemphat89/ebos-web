import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getRfmReport } from "@/features/reports/services/rfm.service";
import { RFM_SEGMENTS, type RfmSegmentKey } from "@/domain/analytics/rfm.calc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { getLocale } from "@/lib/i18n/locale";
import { formatTHB } from "@/lib/format";

/** Segments needing action are visually louder than healthy ones. */
const SEGMENT_VARIANT: Record<RfmSegmentKey, "success" | "warning" | "danger" | "neutral"> = {
  champions: "success",
  loyal: "success",
  potential_loyalist: "success",
  new: "neutral",
  promising: "neutral",
  need_attention: "warning",
  at_risk: "danger",
  cannot_lose: "danger",
  hibernating: "neutral",
  lost: "neutral",
};

export default async function RfmReportPage() {
  const { data } = await requireDashboardSession();
  const [report, locale] = await Promise.all([getRfmReport(data.companyId), getLocale()]);
  const t = locale === "th";
  const { customers, unattributedOrders, unattributedRevenueExVat } = report;

  const bySegment = new Map<RfmSegmentKey, { count: number; revenue: number }>();
  for (const c of customers) {
    const entry = bySegment.get(c.segment.key) ?? { count: 0, revenue: 0 };
    entry.count += 1;
    entry.revenue += c.monetaryExVat;
    bySegment.set(c.segment.key, entry);
  }
  const segments = [...bySegment.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
  const totalRevenue = customers.reduce((sum, c) => sum + c.monetaryExVat, 0);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/rfm"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "รายงาน RFM" : "RFM Report"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {t
            ? "จัดกลุ่มลูกค้าตามความใหม่ของการซื้อ (R) ความถี่ (F) และมูลค่า (M) คะแนน 1–5 คิดเทียบกับฐานลูกค้าของคุณเอง ไม่ใช่เกณฑ์ตายตัว คำนวณจากคำสั่งซื้อที่จัดส่งแล้ว"
            : "Customers grouped by how recently (R), how often (F) and how much (M) they buy. Scores 1–5 are relative to your own customer base, not fixed thresholds. Based on fulfilled orders."}
        </p>
      </div>

      {unattributedOrders > 0 && (
        <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
          {t
            ? `คำสั่งซื้อ ${unattributedOrders} รายการ (${formatTHB(unattributedRevenueExVat)}) ไม่มีรหัสสมาชิก จึงไม่ถูกนำมาคิด RFM — ยิ่งเก็บ Member ID ได้มาก การแบ่งกลุ่มยิ่งแม่นยำ`
            : `${unattributedOrders} fulfilled order${unattributedOrders === 1 ? "" : "s"} (${formatTHB(unattributedRevenueExVat)}) carry no Member ID and are excluded from RFM — the more sales you capture a Member ID for, the more of your revenue these segments actually speak for.`}
        </p>
      )}

      {customers.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t
            ? "ยังไม่มีลูกค้าที่ระบุตัวตนได้ — นำเข้าบันทึกการขายที่มีคอลัมน์ member_id เพื่อเริ่มใช้รายงานนี้"
            : "No identified customers yet — import sales records with a member_id column to populate this report."}
        </p>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {segments.map(([key, agg]) => {
              const segment = RFM_SEGMENTS[key];
              return (
                <Card key={key} className="flex flex-col gap-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={SEGMENT_VARIANT[key]}>{t ? segment.labelTh : segment.labelEn}</Badge>
                    <span className="font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                      {agg.count} {t ? "ราย" : agg.count === 1 ? "customer" : "customers"}
                    </span>
                  </div>
                  <div className="font-[var(--font-mono)] text-base font-semibold text-[var(--color-ink)]">
                    {formatTHB(agg.revenue)}
                    <span className="ml-1.5 font-[var(--font-sans)] text-[11px] font-normal text-[var(--color-ink-muted)]">
                      {totalRevenue > 0 ? `${((agg.revenue / totalRevenue) * 100).toFixed(0)}%` : "—"}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                    {t ? segment.actionTh : segment.actionEn}
                  </p>
                </Card>
              );
            })}
          </div>

          <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">
            {t ? `ลูกค้าทั้งหมด (${customers.length})` : `All customers (${customers.length})`}
          </h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t ? "รหัสสมาชิก" : "Member ID"}</TableHead>
                  <TableHead>{t ? "ชื่อ" : "Name"}</TableHead>
                  <TableHead className="text-right">{t ? "ซื้อล่าสุด (วันก่อน)" : "Last order (days ago)"}</TableHead>
                  <TableHead className="text-right">{t ? "จำนวนครั้ง" : "Orders"}</TableHead>
                  <TableHead className="text-right">{t ? "มูลค่า (ไม่รวม VAT)" : "Value (ex-VAT)"}</TableHead>
                  <TableHead className="text-center">R</TableHead>
                  <TableHead className="text-center">F</TableHead>
                  <TableHead className="text-center">M</TableHead>
                  <TableHead>{t ? "กลุ่ม" : "Segment"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => (
                  <TableRow key={c.customerId}>
                    <TableCell className="font-[var(--font-mono)] text-xs">{c.memberId ?? "—"}</TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{c.recencyDays}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{c.orderCount}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs font-semibold">
                      {formatTHB(c.monetaryExVat)}
                    </TableCell>
                    <TableCell className="text-center font-[var(--font-mono)] text-xs">{c.recencyScore}</TableCell>
                    <TableCell className="text-center font-[var(--font-mono)] text-xs">{c.frequencyScore}</TableCell>
                    <TableCell className="text-center font-[var(--font-mono)] text-xs">{c.monetaryScore}</TableCell>
                    <TableCell>
                      <Badge variant={SEGMENT_VARIANT[c.segment.key]}>
                        {t ? c.segment.labelTh : c.segment.labelEn}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </AppShell>
  );
}
