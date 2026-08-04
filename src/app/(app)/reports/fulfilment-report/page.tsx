import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getFulfilmentSummary } from "@/features/reports/services/reports.service";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getLocale } from "@/lib/i18n/locale";

const STATUS_LABELS: Record<string, { en: string; th: string }> = {
  draft: { en: "Draft", th: "ฉบับร่าง" },
  confirmed: { en: "Confirmed", th: "ยืนยันแล้ว" },
  fulfilled: { en: "Fulfilled", th: "จัดส่งแล้ว" },
  cancelled: { en: "Cancelled", th: "ยกเลิก" },
};

export default async function FulfilmentReportPage() {
  const { data } = await requireDashboardSession();
  const [summary, locale] = await Promise.all([getFulfilmentSummary(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/fulfilment-report"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "รายงานการจัดส่งคำสั่งซื้อ" : "Fulfilment Report"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "จำนวนคำสั่งซื้อตามสถานะ และคำสั่งซื้อที่รอจัดส่งนานที่สุด" : "Sales orders by status, and which confirmed orders have been waiting longest."}
        </p>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary.statusCounts.map((s) => (
          <Card key={s.status} className="p-4">
            <div className="text-xs text-[var(--color-ink-muted)]">{STATUS_LABELS[s.status]?.[t ? "th" : "en"] ?? s.status}</div>
            <div className="mt-1 font-[var(--font-mono)] text-2xl font-semibold text-[var(--color-ink)]">{s.count}</div>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">
        {t ? "รอจัดส่ง (เรียงตามระยะเวลารอนานสุด)" : "Pending fulfilment (longest waiting first)"}
      </h2>
      {summary.pendingOrders.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ไม่มีคำสั่งซื้อรอจัดส่ง" : "Nothing pending fulfilment."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "เลขที่คำสั่งซื้อ" : "Order #"}</TableHead>
              <TableHead>{t ? "ลูกค้า" : "Customer"}</TableHead>
              <TableHead>{t ? "วันที่สั่งซื้อ" : "Order date"}</TableHead>
              <TableHead className="text-right">{t ? "รอมาแล้ว (วัน)" : "Days pending"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.pendingOrders.map((o) => (
              <TableRow key={o.orderNo}>
                <TableCell className="font-[var(--font-mono)] text-xs">{o.orderNo}</TableCell>
                <TableCell className="font-medium">{o.customerName}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{o.orderDate}</TableCell>
                <TableCell className="text-right">
                  <Badge variant={o.daysPending > 3 ? "danger" : o.daysPending > 1 ? "warning" : "neutral"}>
                    {o.daysPending}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
